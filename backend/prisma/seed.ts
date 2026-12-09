import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as crypto from 'crypto';

function hashPassword(plain: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Clearing existing database records...');
  await prisma.stockOpnameItem.deleteMany();
  await prisma.stockOpname.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding users (admin & staff)...');
  await prisma.user.createMany({
    data: [
      { username: 'admin', passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'admin123'), role: 'ADMIN' },
      { username: 'staff', passwordHash: hashPassword(process.env.STAFF_PASSWORD || 'staff123'), role: 'STAFF' },
    ],
  });

  console.log('Seeding realistic products, variants, and barcodes...');
  const catalog = [
    {
      name: 'Kaos Polos Cotton Combed 30s',
      slug: 'kaos-polos-cotton-combed-30s',
      description: 'Kaos harian bahan cotton combed 30s adem dan nyaman.',
      variants: [
        { sku: 'KAOS-HTM-M', barcode: '899100100001', name: 'Hitam - M', price: 85000, discountType: 'PERCENTAGE', discountValue: 10, stock: 24 },
        { sku: 'KAOS-HTM-L', barcode: '899100100002', name: 'Hitam - L', price: 85000, discountType: 'PERCENTAGE', discountValue: 10, stock: 18 },
        { sku: 'KAOS-PTH-M', barcode: '899100100003', name: 'Putih - M', price: 85000, discountType: 'NONE', discountValue: 0, stock: 12 },
      ],
    },
    {
      name: 'Sepatu Sneakers Canvas Low',
      slug: 'sepatu-sneakers-canvas-low',
      description: 'Sneakers kasual ringan dengan sol karet anti-slip.',
      variants: [
        { sku: 'SNK-41', barcode: '899100100004', name: 'Putih - Size 41', price: 249000, discountType: 'FIXED', discountValue: 25000, stock: 9 },
        { sku: 'SNK-42', barcode: '899100100005', name: 'Putih - Size 42', price: 249000, discountType: 'FIXED', discountValue: 25000, stock: 4 },
      ],
    },
    {
      name: 'Topi Baseball Twill',
      slug: 'topi-baseball-twill',
      description: 'Topi katun twill dengan strap belakang adjustable.',
      variants: [
        { sku: 'TOPI-NVY', barcode: '899100100006', name: 'Navy - All Size', price: 65000, discountType: 'NONE', discountValue: 0, stock: 15 },
      ],
    },
    {
      name: 'Tumbler Stainless 500ml',
      slug: 'tumbler-stainless-500ml',
      description: 'Tumbler vacuum insulated tahan panas & dingin hingga 12 jam.',
      variants: [
        { sku: 'TMB-500-BLK', barcode: '899100100007', name: 'Matte Black', price: 120000, discountType: 'PERCENTAGE', discountValue: 15, stock: 0 },
      ],
    },
    {
      name: 'Tas Ransel Laptop 15.6 Inch',
      slug: 'tas-ransel-laptop-15-6',
      description: 'Tas ransel water-resistant dengan kompartemen laptop empuk.',
      variants: [
        { sku: 'BAG-LPT-GRY', barcode: '899100100008', name: 'Dark Grey', price: 320000, discountType: 'FIXED', discountValue: 20000, stock: 11 },
      ],
    },
    {
      name: 'Kemeja Flanel Kotak',
      slug: 'kemeja-flanel-kotak',
      description: 'Kemeja flanel lengan panjang bahan lembut dan hangat.',
      variants: [
        { sku: 'FLN-MRH-L', barcode: '899100100009', name: 'Merah - L', price: 165000, discountType: 'NONE', discountValue: 0, stock: 14 },
        { sku: 'FLN-NVY-L', barcode: '899100100010', name: 'Navy - L', price: 165000, discountType: 'NONE', discountValue: 0, stock: 3 },
      ],
    },
    {
      name: 'Botol Minum Sport 750ml',
      slug: 'botol-minum-sport-750ml',
      description: 'Botol minum BPA-free ringan untuk olahraga dan aktivitas luar.',
      variants: [
        { sku: 'BTL-750-BLU', barcode: '899100100011', name: 'Ocean Blue', price: 55000, discountType: 'NONE', discountValue: 0, stock: 30 },
      ],
    },
    {
      name: 'Dompet Kulit Minimalis',
      slug: 'dompet-kulit-minimalis',
      description: 'Dompet lipat tipis dengan 6 slot kartu dan kompartemen uang.',
      variants: [
        { sku: 'DMP-BRW', barcode: '899100100012', name: 'Cokelat Tua', price: 135000, discountType: 'PERCENTAGE', discountValue: 10, stock: 16 },
      ],
    },
  ];

  const createdVariants: any[] = [];
  for (const item of catalog) {
    const product = await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        isActive: true,
        variants: { create: item.variants },
      },
      include: { variants: true },
    });

    for (const v of product.variants) {
      createdVariants.push(v);
      if (v.stock > 0) {
        await prisma.stockMovement.create({
          data: {
            variantId: v.id,
            type: 'IN',
            quantityChange: v.stock,
            stockAfter: v.stock,
            notes: 'Stok awal gudang',
            createdBy: 'admin',
          },
        });
      }
    }
  }

  console.log('Seeding realistic orders...');
  const orderConfigs = [
    { number: 'ORD-20261209-001', method: 'CASH', actor: 'staff', idx: 0, qty: 2 },
    { number: 'ORD-20261209-002', method: 'ONLINE', actor: 'staff', idx: 2, qty: 1 },
    { number: 'ORD-20261209-003', method: 'DEBIT', actor: 'admin', idx: 5, qty: 1 },
    { number: 'ORD-20261209-004', method: 'CASH', actor: 'staff', idx: 7, qty: 2 },
  ];

  for (const cfg of orderConfigs) {
    const v = createdVariants[cfg.idx];
    const unitPrice = Number(v.price);
    const subtotal = unitPrice * cfg.qty;
    const order = await prisma.order.create({
      data: {
        orderNumber: cfg.number,
        totalAmount: subtotal,
        paymentMethod: cfg.method,
        status: 'COMPLETED',
        items: {
          create: [{ variantId: v.id, quantity: cfg.qty, unitPrice, subtotal }],
        },
      },
    });
    const updated = await prisma.productVariant.update({
      where: { id: v.id },
      data: { stock: { decrement: cfg.qty } },
    });
    await prisma.stockMovement.create({
      data: {
        variantId: v.id,
        type: 'OUT',
        quantityChange: -cfg.qty,
        stockAfter: updated.stock,
        referenceId: order.id,
        notes: `Penjualan ${cfg.number}`,
        createdBy: cfg.actor,
      },
    });
  }

  console.log('Seeding realistic stock opname sessions...');
  const vOp = createdVariants[0];
  const completedOp = await prisma.stockOpname.create({
    data: {
      opnameNumber: 'OPN-20261208-001',
      opnameDate: new Date('2026-12-08'),
      status: 'COMPLETED',
      createdBy: 'admin',
      completedAt: new Date('2026-12-08T17:00:00Z'),
      items: {
        create: [
          {
            variantId: vOp.id,
            systemStock: vOp.stock,
            physicalStock: vOp.stock,
            difference: 0,
            notes: 'Sesuai perhitungan fisik',
          },
        ],
      },
    },
  });

  await prisma.stockOpname.create({
    data: {
      opnameNumber: 'OPN-20261209-002',
      opnameDate: new Date(),
      status: 'DRAFT',
      createdBy: 'staff',
      items: {
        create: createdVariants.slice(0, 4).map((v) => ({
          variantId: v.id,
          systemStock: v.stock,
          physicalStock: v.stock,
          difference: 0,
          notes: null,
        })),
      },
    },
  });

  console.log(`Seed complete! Created ${catalog.length} products, ${orderConfigs.length} orders, and 2 opname sessions (completed: ${completedOp.opnameNumber}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
