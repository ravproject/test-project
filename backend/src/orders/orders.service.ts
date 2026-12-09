import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/order.dto';
import { calculateFinalPrice } from '../common/pricing.util';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.order.findMany({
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

  async create(dto: CreateOrderDto) {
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
          },
        });
      }

      return order;
    });
  }
}
