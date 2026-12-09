import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  const existing = await prisma.product.count();
  if (existing > 0) {
    console.log('Database already seeded. Skipping.');
    return;
  }

  const p1 = await prisma.product.create({
    data: {
      name: 'Kaos Polos Premium Cotton',
      slug: 'kaos-polos-premium-cotton',
      description: 'Kaos bahan cotton combed 30s, nyaman dipakai sehari-hari.',
      images: {
        create: [
          {
            url: 'https://placehold.co/600x400/4f46e5/ffffff?text=Kaos+Polos',
            isPrimary: true,
            sortOrder: 0,
          },
        ],
      },
      variants: {
        create: [
          {
            sku: 'KAOS-HITAM-M',
            name: 'Hitam - M',
            price: 85000,
            discountType: 'PERCENTAGE',
            discountValue: 10,
            stock: 25,
          },
          {
            sku: 'KAOS-HITAM-L',
            name: 'Hitam - L',
            price: 85000,
            discountType: 'PERCENTAGE',
            discountValue: 10,
            stock: 15,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const p2 = await prisma.product.create({
    data: {
      name: 'Sepatu Sneakers Canvas',
      slug: 'sepatu-sneakers-canvas',
      description: 'Sneakers kasual ringan dengan sol karet anti-slip.',
      images: {
        create: [
          {
            url: 'https://placehold.co/600x400/059669/ffffff?text=Sneakers',
            isPrimary: true,
            sortOrder: 0,
          },
        ],
      },
      variants: {
        create: [
          {
            sku: 'SNK-42',
            name: 'Putih - Size 42',
            price: 250000,
            discountType: 'FIXED',
            discountValue: 25000,
            stock: 8,
          },
          {
            sku: 'SNK-43',
            name: 'Putih - Size 43',
            price: 250000,
            discountType: 'FIXED',
            discountValue: 25000,
            stock: 3,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const p3 = await prisma.product.create({
    data: {
      name: 'Topi Baseball Twill',
      slug: 'topi-baseball-twill',
      description: 'Topi katun twill dengan strap belakang adjustable.',
      images: {
        create: [
          {
            url: 'https://placehold.co/600x400/d97706/ffffff?text=Topi+Baseball',
            isPrimary: true,
            sortOrder: 0,
          },
        ],
      },
      variants: {
        create: [
          {
            sku: 'TOPI-NAVY',
            name: 'Navy - All Size',
            price: 65000,
            discountType: 'NONE',
            discountValue: 0,
            stock: 12,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const p4 = await prisma.product.create({
    data: {
      name: 'Tumbler Stainless 500ml',
      slug: 'tumbler-stainless-500ml',
      description: 'Tumbler vacuum insulated tahan panas & dingin hingga 12 jam.',
      images: {
        create: [
          {
            url: 'https://placehold.co/600x400/dc2626/ffffff?text=Tumbler',
            isPrimary: true,
            sortOrder: 0,
          },
        ],
      },
      variants: {
        create: [
          {
            sku: 'TMB-500-BLK',
            name: 'Matte Black',
            price: 120000,
            discountType: 'PERCENTAGE',
            discountValue: 15,
            stock: 0,
          },
        ],
      },
    },
    include: { variants: true },
  });

  const allVariants = [...p1.variants, ...p2.variants, ...p3.variants, ...p4.variants];

  for (const v of allVariants) {
    if (v.stock > 0) {
      await prisma.stockMovement.create({
        data: {
          variantId: v.id,
          type: 'IN',
          quantityChange: v.stock,
          stockAfter: v.stock,
          notes: 'Initial seed stock',
        },
      });
    }
  }

  // Seed Orders (Transaksi)
  const vKaosM = p1.variants[0];
  const vTopi = p3.variants[0];
  const order1 = await prisma.order.create({
    data: {
      orderNumber: 'ORD-20261209-001',
      totalAmount: 218000,
      status: 'COMPLETED',
      items: {
        create: [
          {
            variantId: vKaosM.id,
            quantity: 2,
            unitPrice: 76500,
            subtotal: 153000,
          },
          {
            variantId: vTopi.id,
            quantity: 1,
            unitPrice: 65000,
            subtotal: 65000,
          },
        ],
      },
    },
  });

  await prisma.stockMovement.createMany({
    data: [
      {
        variantId: vKaosM.id,
        type: 'OUT',
        quantityChange: -2,
        stockAfter: vKaosM.stock,
        referenceId: order1.id,
        notes: `Order ${order1.orderNumber}`,
      },
      {
        variantId: vTopi.id,
        type: 'OUT',
        quantityChange: -1,
        stockAfter: vTopi.stock,
        referenceId: order1.id,
        notes: `Order ${order1.orderNumber}`,
      },
    ],
  });

  // Seed Stock Opname (1 COMPLETED, 1 DRAFT)
  const vSnk42 = p2.variants[0];
  const opname1 = await prisma.stockOpname.create({
    data: {
      opnameNumber: 'OPN-20261209-001',
      status: 'COMPLETED',
      createdBy: 'admin',
      completedAt: new Date(),
      items: {
        create: [
          {
            variantId: vSnk42.id,
            systemStock: 10,
            physicalStock: 8,
            difference: -2,
            notes: '2 pasang rusak di gudang',
          },
        ],
      },
    },
  });

  await prisma.stockMovement.create({
    data: {
      variantId: vSnk42.id,
      type: 'OPNAME_ADJUSTMENT',
      quantityChange: -2,
      stockAfter: 8,
      referenceId: opname1.id,
      notes: `Stock Opname ${opname1.opnameNumber}`,
    },
  });

  await prisma.stockOpname.create({
    data: {
      opnameNumber: 'OPN-20261209-002',
      status: 'DRAFT',
      createdBy: 'staff',
      items: {
        create: [
          {
            variantId: vKaosM.id,
            systemStock: vKaosM.stock,
            physicalStock: vKaosM.stock,
            difference: 0,
            notes: 'Cek rutin mingguan',
          },
          {
            variantId: vTopi.id,
            systemStock: vTopi.stock,
            physicalStock: vTopi.stock - 1,
            difference: -1,
            notes: 'Selisih 1 pcs belum dikonfirmasi',
          },
        ],
      },
    },
  });

  console.log('Seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
