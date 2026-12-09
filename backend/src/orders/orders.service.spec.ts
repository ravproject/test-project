import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';

vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      order: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      orderItem: {
        deleteMany: vi.fn(),
      },
      productVariant: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      stockMovement: {
        create: vi.fn(),
      },
      $transaction: vi.fn((cb) => cb(prisma)),
    };
    service = new OrdersService(prisma);
  });

  it('findAll returns list of orders', async () => {
    prisma.order.findMany.mockResolvedValue([{ id: 'o1', orderNumber: 'ORD-1' }]);
    const res = await service.findAll();
    expect(res).toHaveLength(1);
  });

  it('create throws BadRequestException when items array is empty', async () => {
    await expect(service.create({ items: [] })).rejects.toThrow(BadRequestException);
  });

  it('create throws NotFoundException when variant does not exist', async () => {
    prisma.productVariant.findFirst.mockResolvedValue(null);
    await expect(service.create({ items: [{ variantId: 'v-missing', quantity: 1 }] })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('create throws BadRequestException when stock is insufficient (race condition / oversell)', async () => {
    prisma.productVariant.findFirst.mockResolvedValue({
      id: 'v1',
      name: 'Default',
      stock: 1,
      product: { name: 'Kaos' },
    });
    prisma.productVariant.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.create({ items: [{ variantId: 'v1', quantity: 2 }] })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('create deducts stock atomically and records stock movement', async () => {
    prisma.productVariant.findFirst.mockResolvedValue({
      id: 'v1',
      name: 'Default',
      price: 50000,
      discountType: 'PERCENTAGE',
      discountValue: 10,
      stock: 10,
      product: { name: 'Kaos' },
    });
    prisma.productVariant.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.create.mockResolvedValue({ id: 'o1', orderNumber: 'ORD-123', totalAmount: 90000 });

    const res = await service.create({ items: [{ variantId: 'v1', quantity: 2 }] });
    expect(res.totalAmount).toBe(90000);
    expect(prisma.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variantId: 'v1',
          type: 'OUT',
          quantityChange: -2,
          stockAfter: 8,
        }),
      }),
    );
  });

  it('findAll applies search, paymentMethod, and date filters', async () => {
    prisma.order.findMany.mockResolvedValue([]);
    await service.findAll({
      search: 'ORD-1',
      paymentMethod: 'CASH',
      startDate: '2026-12-01',
      endDate: '2026-12-09',
    });
    await service.findAll({ startDate: '2026-12-01' });
    await service.findAll({ endDate: '2026-12-09' });
    expect(prisma.order.findMany).toHaveBeenCalledTimes(3);
  });

  it('update restores old stock, deducts new stock, and updates order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'o1',
      orderNumber: 'ORD-1',
      paymentMethod: 'CASH',
      items: [{ variantId: 'v1', quantity: 2 }],
    });
    prisma.productVariant.update.mockResolvedValue({ id: 'v1', stock: 10 });
    prisma.productVariant.findUnique
      .mockResolvedValueOnce({ id: 'v1', sku: 'SKU-1', price: 10000, discountType: 'NONE', discountValue: 0, stock: 10 })
      .mockResolvedValueOnce({ id: 'v1', stock: 7 });
    prisma.productVariant.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.update.mockResolvedValue({ id: 'o1', orderNumber: 'ORD-1', totalAmount: 30000 });

    const res = await service.update('o1', {
      paymentMethod: 'DEBIT',
      items: [{ variantId: 'v1', quantity: 3 }],
    });
    expect(res.totalAmount).toBe(30000);
    expect(prisma.stockMovement.create).toHaveBeenCalledTimes(2);
  });

  it('update throws BadRequestException when items empty or NotFoundException when missing', async () => {
    await expect(service.update('o1', { items: [] })).rejects.toThrow(BadRequestException);
    prisma.order.findUnique.mockResolvedValue(null);
    await expect(service.update('missing', { items: [{ variantId: 'v1', quantity: 1 }] })).rejects.toThrow(NotFoundException);
  });

  it('update throws NotFoundException when variant missing or BadRequestException when stock insufficient', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'o1',
      orderNumber: 'ORD-1',
      paymentMethod: 'CASH',
      items: [],
    });
    prisma.productVariant.findUnique.mockResolvedValueOnce(null);
    await expect(service.update('o1', { items: [{ variantId: 'missing', quantity: 1 }] })).rejects.toThrow(NotFoundException);

    prisma.productVariant.findUnique.mockResolvedValueOnce({ id: 'v1', sku: 'SKU-1', stock: 0 });
    prisma.productVariant.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.update('o1', { items: [{ variantId: 'v1', quantity: 5 }] })).rejects.toThrow(BadRequestException);
  });

  it('remove restores stock and deletes order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'o1',
      orderNumber: 'ORD-1',
      items: [{ variantId: 'v1', quantity: 2 }],
    });
    prisma.productVariant.update.mockResolvedValue({ id: 'v1', stock: 12 });

    const res = await service.remove('o1');
    expect(res.success).toBe(true);
    expect(prisma.order.delete).toHaveBeenCalledWith({ where: { id: 'o1' } });
  });

  it('remove throws NotFoundException when order missing', async () => {
    prisma.order.findUnique.mockResolvedValue(null);
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
  });
});
