import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { calculateFinalPrice } from '../common/pricing.util';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private formatProduct(product: any) {
    return {
      ...product,
      variants: product.variants?.map((v: any) => ({
        ...v,
        finalPrice: calculateFinalPrice(v.price, v.discountType, v.discountValue),
      })),
    };
  }

  async findAll(query: { search?: string; page?: number; limit?: number; inStockOnly?: boolean }) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: query.search, mode: 'insensitive' } } } },
        { variants: { some: { barcode: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }

    if (query.inStockOnly) {
      where.variants = { some: { stock: { gt: 0 }, deletedAt: null } };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          variants: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
          images: { orderBy: { sortOrder: 'asc' } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: items.map((p) => this.formatProduct(p)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        variants: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    return this.formatProduct(product);
  }

  async create(dto: CreateProductDto) {
    const slug = `${dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          isActive: dto.isActive ?? true,
          variants: {
            create: dto.variants.map((v) => ({
              sku: v.sku,
              barcode: v.barcode || null,
              name: v.name || 'Default',
              price: v.price,
              discountType: v.discountType || 'NONE',
              discountValue: v.discountValue || 0,
              stock: v.stock,
            })),
          },
          images: dto.images?.length
            ? {
                create: dto.images.map((img, idx) => ({
                  url: img.url,
                  isPrimary: img.isPrimary ?? idx === 0,
                  sortOrder: idx,
                })),
              }
            : undefined,
        },
        include: { variants: true, images: true },
      });

      for (const variant of created.variants) {
        if (variant.stock > 0) {
          await tx.stockMovement.create({
            data: {
              variantId: variant.id,
              type: 'IN',
              quantityChange: variant.stock,
              stockAfter: variant.stock,
              notes: 'Initial stock on product creation',
            },
          });
        }
      }

      return created;
    });

    return this.formatProduct(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.variants) {
        await tx.productVariant.updateMany({
          where: { productId: id },
          data: { deletedAt: new Date() },
        });
        for (const v of dto.variants) {
          await tx.productVariant.upsert({
            where: { sku: v.sku },
            update: {
              name: v.name || 'Default',
              barcode: v.barcode || null,
              price: v.price,
              discountType: v.discountType || 'NONE',
              discountValue: v.discountValue || 0,
              stock: v.stock,
              deletedAt: null,
            },
            create: {
              productId: id,
              sku: v.sku,
              barcode: v.barcode || null,
              name: v.name || 'Default',
              price: v.price,
              discountType: v.discountType || 'NONE',
              discountValue: v.discountValue || 0,
              stock: v.stock,
            },
          });
        }
      }

      if (dto.images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: dto.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            isPrimary: img.isPrimary ?? idx === 0,
            sortOrder: idx,
          })),
        });
      }

      return tx.product.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          isActive: dto.isActive,
        },
        include: {
          variants: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
          images: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    return this.formatProduct(updated);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return { success: true, message: 'Produk berhasil dihapus' };
  }
}
