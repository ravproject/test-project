import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/order.dto';
import { calculateFinalPrice } from '../common/pricing.util';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: { search?: string; paymentMethod?: string; startDate?: string; endDate?: string } = {}) {
    const where: any = {};
    if (query.search) {
      where.orderNumber = { contains: query.search, mode: 'insensitive' };
    }
    if (query.paymentMethod) {
      where.paymentMethod = query.paymentMethod;
    }
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    return this.prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            variant: { include: { product: true } },
          },
        },
      },
    });
  }

  async create(dto: CreateOrderDto, createdBy?: string) {
    if (!dto.items?.length) {
      throw new BadRequestException('Minimal 1 item harus dipilih');
    }

    return this.prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const orderItemsData: {
        variantId: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        stockAfter: number;
      }[] = [];

      for (const item of dto.items) {
        const variant = await tx.productVariant.findFirst({
          where: { id: item.variantId, deletedAt: null },
          include: { product: true },
        });

        if (!variant) {
          throw new NotFoundException(`Varian ${item.variantId} tidak ditemukan`);
        }

        // Atomic conditional update to prevent race condition / overselling
        const updated = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new BadRequestException(
            `Stok untuk "${variant.product.name} - ${variant.name}" tidak mencukupi (tersisa ${variant.stock})`,
          );
        }

        const unitPrice = calculateFinalPrice(
          Number(variant.price),
          variant.discountType,
          Number(variant.discountValue),
        );
        const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;
        totalAmount += subtotal;

        orderItemsData.push({
          variantId: variant.id,
          quantity: item.quantity,
          unitPrice,
          subtotal,
          stockAfter: variant.stock - item.quantity,
        });
      }

      const orderNumber = `ORD-${Date.now()}`;
      const order = await tx.order.create({
        data: {
          orderNumber,
          totalAmount: Math.round(totalAmount * 100) / 100,
          paymentMethod: dto.paymentMethod || 'CASH',
          status: 'COMPLETED',
          items: {
            create: orderItemsData.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              subtotal: i.subtotal,
            })),
          },
        },
        include: { items: true },
      });

      for (const i of orderItemsData) {
        await tx.stockMovement.create({
          data: {
            variantId: i.variantId,
            type: 'OUT',
            quantityChange: -i.quantity,
            stockAfter: i.stockAfter,
            referenceId: order.id,
            notes: `Penjualan ${orderNumber}`,
            createdBy,
          },
        });
      }

      return order;
    });
  }

  async update(id: string, dto: CreateOrderDto, createdBy?: string) {
    if (!dto.items?.length) {
      throw new BadRequestException('Minimal 1 item harus dipilih');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!existing) {
        throw new NotFoundException(`Order ${id} tidak ditemukan`);
      }

      // 1. Restore old stock
      for (const oldItem of existing.items) {
        const restored = await tx.productVariant.update({
          where: { id: oldItem.variantId },
          data: { stock: { increment: oldItem.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            variantId: oldItem.variantId,
            type: 'IN',
            quantityChange: oldItem.quantity,
            stockAfter: restored.stock,
            referenceId: existing.id,
            notes: `Edit transaksi ${existing.orderNumber} (pengembalian stok)`,
            createdBy,
          },
        });
      }

      // 2. Delete old items
      await tx.orderItem.deleteMany({ where: { orderId: id } });

      // 3. Deduct new stock & compute new totals
      let totalAmount = 0;
      const newItemsData: {
        variantId: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        stockAfter: number;
      }[] = [];

      for (const item of dto.items) {
        const variant = await tx.productVariant.findUnique({ where: { id: item.variantId } });
        if (!variant) {
          throw new NotFoundException(`Varian ${item.variantId} tidak ditemukan`);
        }
        const decremented = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (decremented.count === 0) {
          throw new BadRequestException(`Stok tidak cukup untuk ${variant.sku}`);
        }
        const updatedVariant = await tx.productVariant.findUnique({ where: { id: item.variantId } });
        const unitPrice = calculateFinalPrice(
          Number(variant.price),
          variant.discountType,
          Number(variant.discountValue),
        );
        const subtotal = unitPrice * item.quantity;
        totalAmount += subtotal;
        newItemsData.push({
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice,
          subtotal,
          stockAfter: updatedVariant?.stock ?? 0,
        });
      }

      const updatedOrder = await tx.order.update({
        where: { id },
        data: {
          totalAmount,
          paymentMethod: dto.paymentMethod || existing.paymentMethod,
          items: {
            create: newItemsData.map(({ variantId, quantity, unitPrice, subtotal }) => ({
              variantId,
              quantity,
              unitPrice,
              subtotal,
            })),
          },
        },
        include: { items: true },
      });

      for (const i of newItemsData) {
        await tx.stockMovement.create({
          data: {
            variantId: i.variantId,
            type: 'OUT',
            quantityChange: -i.quantity,
            stockAfter: i.stockAfter,
            referenceId: updatedOrder.id,
            notes: `Edit transaksi ${updatedOrder.orderNumber} (penyesuaian baru)`,
            createdBy,
          },
        });
      }

      return updatedOrder;
    });
  }

  async remove(id: string, createdBy?: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!existing) {
        throw new NotFoundException(`Order ${id} tidak ditemukan`);
      }

      for (const item of existing.items) {
        const restored = await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'IN',
            quantityChange: item.quantity,
            stockAfter: restored.stock,
            referenceId: existing.id,
            notes: `Hapus transaksi ${existing.orderNumber}`,
            createdBy,
          },
        });
      }

      await tx.order.delete({ where: { id } });
      return { success: true };
    });
  }
}
