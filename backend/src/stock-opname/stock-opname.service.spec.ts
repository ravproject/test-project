import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { StockOpnameService } from './stock-opname.service';

vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('StockOpnameService', () => {
  let service: StockOpnameService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      stockOpname: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      stockOpnameItem: {
        findFirst: vi.fn(),
        update: vi.fn(),
      },
      productVariant: {
        findMany: vi.fn(),
        update: vi.fn(),
      },
      stockMovement: {
        create: vi.fn(),
      },
      $transaction: vi.fn((cb) => cb(prisma)),
    };
    service = new StockOpnameService(prisma);
  });

  it('findAll returns stock opnames', async () => {
    prisma.stockOpname.findMany.mockResolvedValue([{ id: 'op1', status: 'DRAFT' }]);
    const res = await service.findAll();
    expect(res).toHaveLength(1);
  });

  it('create with specific items maps physicalStock from input', async () => {
    prisma.productVariant.findMany.mockResolvedValue([{ id: 'v1', stock: 10 }]);
    prisma.stockOpname.create.mockResolvedValue({ id: 'op2', status: 'DRAFT' });

    const res = await service.create({
      opnameDate: '2026-12-09',
      items: [{ variantId: 'v1', physicalStock: 8, notes: 'Rusak 2' }],
    });

    expect(res.id).toBe('op2');
    expect(prisma.productVariant.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['v1'] }, deletedAt: null },
    });
  });

  it('create creates a DRAFT stock opname for all variants', async () => {
    prisma.productVariant.findMany.mockResolvedValue([{ id: 'v1', stock: 10 }]);
    prisma.stockOpname.create.mockResolvedValue({ id: 'op1', status: 'DRAFT' });

    const res = await service.create({});
    expect(res.status).toBe('DRAFT');
  });

  it('updateItems throws NotFoundException if opname missing', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue(null);
    await expect(service.updateItems('missing', { items: [] })).rejects.toThrow(NotFoundException);
  });

  it('updateItems throws BadRequestException if opname is already COMPLETED', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue({ id: 'op1', status: 'COMPLETED' });
    await expect(service.updateItems('op1', { items: [] })).rejects.toThrow(BadRequestException);
  });

  it('updateItems updates physicalStock and difference', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue({ id: 'op1', status: 'DRAFT' });
    prisma.stockOpnameItem.findFirst.mockResolvedValue({ id: 'item1', systemStock: 10 });

    await service.updateItems('op1', { items: [{ variantId: 'v1', physicalStock: 8, notes: 'Hilang 2' }] });
    expect(prisma.stockOpnameItem.update).toHaveBeenCalledWith({
      where: { id: 'item1' },
      data: { physicalStock: 8, difference: -2, notes: 'Hilang 2' },
    });
  });

  it('finalize throws NotFoundException if opname missing', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue(null);
    await expect(service.finalize('missing')).rejects.toThrow(NotFoundException);
  });

  it('finalize throws BadRequestException if already COMPLETED', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue({ id: 'op1', status: 'COMPLETED', items: [] });
    await expect(service.finalize('op1')).rejects.toThrow(BadRequestException);
  });

  it('finalize updates variant stock and logs OPNAME_ADJUSTMENT', async () => {
    prisma.stockOpname.findUnique.mockResolvedValue({
      id: 'op1',
      opnameNumber: 'OPN-1',
      status: 'DRAFT',
      items: [{ variantId: 'v1', physicalStock: 8, difference: -2, notes: 'Rusak' }],
    });
    prisma.stockOpname.update.mockResolvedValue({ id: 'op1', status: 'COMPLETED' });

    const res = await service.finalize('op1');
    expect(res.status).toBe('COMPLETED');
    expect(prisma.productVariant.update).toHaveBeenCalledWith({
      where: { id: 'v1' },
      data: { stock: 8 },
    });
    expect(prisma.stockMovement.create).toHaveBeenCalledTimes(1);
  });

  it('update edits opnameDate for DRAFT opname and throws on missing/COMPLETED', async () => {
    prisma.stockOpname.findUnique.mockResolvedValueOnce(null);
    await expect(service.update('missing', { opnameDate: '2026-12-09' })).rejects.toThrow(NotFoundException);

    prisma.stockOpname.findUnique.mockResolvedValueOnce({ id: 'op1', status: 'COMPLETED' });
    await expect(service.update('op1', { opnameDate: '2026-12-09' })).rejects.toThrow(BadRequestException);

    prisma.stockOpname.findUnique.mockResolvedValueOnce({ id: 'op1', status: 'DRAFT', opnameDate: new Date() });
    prisma.stockOpname.update.mockResolvedValue({ id: 'op1', status: 'DRAFT' });
    const res = await service.update('op1', { opnameDate: '2026-12-09' });
    expect(res.id).toBe('op1');

    prisma.stockOpname.findUnique.mockResolvedValueOnce({ id: 'op1', status: 'DRAFT', opnameDate: new Date() });
    await service.update('op1', {});
  });

  it('remove deletes DRAFT opname and throws on missing/COMPLETED', async () => {
    prisma.stockOpname.findUnique.mockResolvedValueOnce(null);
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);

    prisma.stockOpname.findUnique.mockResolvedValueOnce({ id: 'op1', status: 'COMPLETED' });
    await expect(service.remove('op1')).rejects.toThrow(BadRequestException);

    prisma.stockOpname.findUnique.mockResolvedValueOnce({ id: 'op1', status: 'DRAFT' });
    const res = await service.remove('op1');
    expect(res.success).toBe(true);
    expect(prisma.stockOpname.delete).toHaveBeenCalledWith({ where: { id: 'op1' } });
  });
});
