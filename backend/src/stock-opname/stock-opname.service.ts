import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStockOpnameDto, UpdateOpnameItemsDto, UpdateStockOpnameDto } from './dto/stock-opname.dto';

@Injectable()
export class StockOpnameService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.stockOpname.findMany({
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

  async create(dto: CreateStockOpnameDto) {
    const opnameNumber = `OPN-${Date.now()}`;

    const variants = dto.items?.length
      ? await this.prisma.productVariant.findMany({
          where: { id: { in: dto.items.map((i) => i.variantId) }, deletedAt: null },
        })
      : await this.prisma.productVariant.findMany({
          where: { deletedAt: null },
        });

    const inputMap = new Map(dto.items?.map((i) => [i.variantId, i]) || []);

    return this.prisma.stockOpname.create({
      data: {
        opnameNumber,
        opnameDate: dto.opnameDate ? new Date(dto.opnameDate) : new Date(),
        status: 'DRAFT',
        items: {
          create: variants.map((v) => {
            const input = inputMap.get(v.id);
            const physicalStock = input ? input.physicalStock : v.stock;
            return {
              variantId: v.id,
              systemStock: v.stock,
              physicalStock,
              difference: physicalStock - v.stock,
              notes: input?.notes,
            };
          }),
        },
      },
      include: {
        items: { include: { variant: { include: { product: true } } } },
      },
    });
  }

  async updateItems(id: string, dto: UpdateOpnameItemsDto) {
    const opname = await this.prisma.stockOpname.findUnique({ where: { id } });
    if (!opname) throw new NotFoundException('Stock Opname tidak ditemukan');
    if (opname.status !== 'DRAFT') {
      throw new BadRequestException('Hanya Stock Opname berstatus DRAFT yang dapat diubah');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        const existing = await tx.stockOpnameItem.findFirst({
          where: { opnameId: id, variantId: item.variantId },
        });
        if (existing) {
          await tx.stockOpnameItem.update({
            where: { id: existing.id },
            data: {
              physicalStock: item.physicalStock,
              difference: item.physicalStock - existing.systemStock,
              notes: item.notes,
            },
          });
        }
      }

      return tx.stockOpname.findUnique({
        where: { id },
        include: { items: { include: { variant: { include: { product: true } } } } },
      });
    });
  }

  async finalize(id: string, createdBy?: string) {
    const opname = await this.prisma.stockOpname.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!opname) throw new NotFoundException('Stock Opname tidak ditemukan');
    if (opname.status !== 'DRAFT') {
      throw new BadRequestException('Stock Opname sudah difinalisasi sebelumnya');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const item of opname.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: item.physicalStock },
        });

        if (item.difference !== 0) {
          await tx.stockMovement.create({
            data: {
              variantId: item.variantId,
              type: 'OPNAME_ADJUSTMENT',
              quantityChange: item.difference,
              stockAfter: item.physicalStock,
              referenceId: opname.id,
              notes: item.notes || `Stock Opname ${opname.opnameNumber}`,
              createdBy,
            },
          });
        }
      }

      return tx.stockOpname.update({
        where: { id },
        data: { status: 'COMPLETED', completedAt: new Date() },
        include: { items: { include: { variant: { include: { product: true } } } } },
      });
    });
  }

  async update(id: string, dto: UpdateStockOpnameDto) {
    const opname = await this.prisma.stockOpname.findUnique({ where: { id } });
    if (!opname) {
      throw new NotFoundException(`Stock Opname ${id} tidak ditemukan`);
    }
    if (opname.status !== 'DRAFT') {
      throw new BadRequestException('Hanya opname berstatus DRAFT yang dapat diedit');
    }

    return this.prisma.stockOpname.update({
      where: { id },
      data: {
        opnameDate: dto.opnameDate ? new Date(dto.opnameDate) : opname.opnameDate,
      },
      include: { items: { include: { variant: { include: { product: true } } } } },
    });
  }

  async remove(id: string) {
    const opname = await this.prisma.stockOpname.findUnique({ where: { id } });
    if (!opname) {
      throw new NotFoundException(`Stock Opname ${id} tidak ditemukan`);
    }
    if (opname.status !== 'DRAFT') {
      throw new BadRequestException('Hanya opname berstatus DRAFT yang dapat dihapus');
    }

    await this.prisma.stockOpname.delete({ where: { id } });
    return { success: true };
  }
}
