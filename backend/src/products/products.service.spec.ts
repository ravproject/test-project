import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';

vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('ProductsService', () => {
  let service: ProductsService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      product: {
        findMany: vi.fn(),
        count: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      productVariant: {
        updateMany: vi.fn(),
        upsert: vi.fn(),
      },
      productImage: {
        deleteMany: vi.fn(),
        createMany: vi.fn(),
      },
      stockMovement: {
        create: vi.fn(),
      },
      $transaction: vi.fn((cb) => cb(prisma)),
    };
    service = new ProductsService(prisma);
  });

  it('findAll returns paginated products with finalPrice', async () => {
    prisma.product.findMany.mockResolvedValue([
      {
        id: 'p1',
        name: 'Kaos',
        variants: [{ id: 'v1', price: 100000, discountType: 'PERCENTAGE', discountValue: 10, stock: 5 }],
        images: [],
      },
    ]);
    prisma.product.count.mockResolvedValue(1);

    const res = await service.findAll({ search: 'Kaos', inStockOnly: true, page: 1, limit: 10 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].variants[0].finalPrice).toBe(90000);
    expect(res.meta.total).toBe(1);
  });

  it('findOne throws NotFoundException when product does not exist', async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('create creates product and logs initial stock movement', async () => {
    prisma.product.create.mockResolvedValue({
      id: 'p1',
      name: 'Sepatu',
      variants: [{ id: 'v1', price: 200000, discountType: 'NONE', discountValue: 0, stock: 10 }],
      images: [],
    });

    const res = await service.create({
      name: 'Sepatu',
      variants: [{ sku: 'SKU-1', price: 200000, stock: 10 }],
      images: [{ url: 'https://img.test/1.jpg' }],
    });

    expect(res.id).toBe('p1');
    expect(prisma.stockMovement.create).toHaveBeenCalledTimes(1);
  });

  it('update updates product, variants, and images', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'p1', variants: [], images: [] });
    prisma.product.update.mockResolvedValue({
      id: 'p1',
      name: 'Sepatu Baru',
      variants: [{ id: 'v1', price: 150000, discountType: 'FIXED', discountValue: 10000, stock: 5 }],
      images: [],
    });

    const res = await service.update('p1', {
      name: 'Sepatu Baru',
      variants: [{ sku: 'SKU-1', price: 150000, discountType: 'FIXED', discountValue: 10000, stock: 5 }],
      images: [{ url: 'https://img.test/2.jpg' }],
    });

    expect(res.variants[0].finalPrice).toBe(140000);
    expect(prisma.productVariant.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.productImage.createMany).toHaveBeenCalledTimes(1);
  });

  it('update without variants/images only updates product fields', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'p1', variants: [], images: [] });
    prisma.product.update.mockResolvedValue({
      id: 'p1',
      name: 'Updated Name',
      variants: [{ id: 'v1', price: 10000, discountType: 'NONE', discountValue: 0, stock: 1 }],
      images: [],
    });

    const res = await service.update('p1', { name: 'Updated Name' });
    expect(res.name).toBe('Updated Name');
    expect(prisma.productVariant.upsert).not.toHaveBeenCalled();
  });

  it('update with minimal variant fields uses defaults', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'p1', variants: [], images: [] });
    prisma.product.update.mockResolvedValue({
      id: 'p1',
      name: 'Sepatu',
      variants: [{ id: 'v1', price: 50000, discountType: 'NONE', discountValue: 0, stock: 2 }],
      images: [],
    });

    const res = await service.update('p1', {
      variants: [{ sku: 'SKU-MIN', price: 50000, stock: 2 }],
    });
    expect(res.variants[0].finalPrice).toBe(50000);
  });

  it('remove soft-deletes product', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'p1', variants: [], images: [] });
    prisma.product.update.mockResolvedValue({ id: 'p1', isActive: false });

    const res = await service.remove('p1');
    expect(res.success).toBe(true);
  });

  it('findAll with search and inStockOnly filters', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(0);

    const res = await service.findAll({ search: 'sepatu', inStockOnly: true, page: 2, limit: 10 });
    expect(res.meta.page).toBe(2);
    expect(res.meta.limit).toBe(10);
  });

  it('create with stock 0 and no images skips initial stock movement', async () => {
    prisma.product.create.mockResolvedValue({
      id: 'p2',
      name: 'Kaos',
      variants: [{ id: 'v2', price: 50000, discountType: 'NONE', discountValue: 0, stock: 0 }],
      images: [],
    });

    const res = await service.create({
      name: 'Kaos',
      variants: [{ sku: 'SKU-0', price: 50000, stock: 0 }],
    });
    expect(res.id).toBe('p2');
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });
});
