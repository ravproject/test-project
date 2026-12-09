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
        create: vi.fn(),
      },
      productVariant: {
        findFirst: vi.fn(),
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
});
