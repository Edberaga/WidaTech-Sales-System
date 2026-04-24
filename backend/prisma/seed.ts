import { faker } from '@faker-js/faker';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PRODUCT_CATALOG: Array<{ name: string; unsplashId: string }> = [
  { name: 'Wireless Noise-Cancelling Headphones', unsplashId: 'photo-1505740420928-5e560c06d30e' },
  { name: 'Portable Bluetooth Speaker', unsplashId: 'photo-1608043152269-423dbba4e7e1' },
  { name: 'Mechanical Gaming Keyboard', unsplashId: 'photo-1541140532154-b024d705b90a' },
  { name: 'Wireless Ergonomic Mouse', unsplashId: 'photo-1527814050087-3793815479db' },
  { name: '4K Ultra HD Monitor', unsplashId: 'photo-1527443224154-c4a3942d3acf' },
  { name: 'USB-C Docking Station', unsplashId: 'photo-1625948515291-69613efd103f' },
  { name: 'Smartphone Stand', unsplashId: 'photo-1583394838336-acd977736f90' },
  { name: 'Wireless Charging Pad', unsplashId: 'photo-1615526675250-06dc1ad54b07' },
  { name: 'Noise-Isolating Earbuds', unsplashId: 'photo-1572569511254-d8f925fe2cbb' },
  { name: 'Laptop Backpack', unsplashId: 'photo-1553062407-98eeb64c6a62' },
  { name: 'Desk Lamp with USB Port', unsplashId: 'photo-1507473885765-e6ed057f782c' },
  { name: 'Ergonomic Office Chair', unsplashId: 'photo-1580480055273-228ff5388ef8' },
  { name: 'Standing Desk Converter', unsplashId: 'photo-1595428774223-ef52624120d2' },
  { name: 'Webcam 1080p', unsplashId: 'photo-1587467512961-120760940315' },
  { name: 'Ring Light for Streaming', unsplashId: 'photo-1608425234255-a2b55f251dbf' },
  { name: 'External SSD 1TB', unsplashId: 'photo-1597872200969-74b1c7a8c2b8' },
  { name: 'Cable Management Sleeve', unsplashId: 'photo-1558618666-fcd25c85cd64' },
  { name: 'Laptop Cooling Pad', unsplashId: 'photo-1496181133206-80ce9b88a853' },
  { name: 'Wireless Presenter', unsplashId: 'photo-1587202372775-e229f172b9d7' },
  { name: 'Travel Router', unsplashId: 'photo-1606904825846-647eb07f5be2' },
];

const unsplashUrl = (id: string): string => `https://images.unsplash.com/${id}?w=400&q=80`;

function randomPriceIDR(): number {
  return faker.number.int({ min: 75_000, max: 7_500_000 });
}

async function main(): Promise<void> {
  console.log('🌱 Seeding database...');

  console.log('  clearing existing data...');
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.product.deleteMany();

  console.log(`  creating ${PRODUCT_CATALOG.length} products...`);
  const products = await Promise.all(
    PRODUCT_CATALOG.map((entry) =>
      prisma.product.create({
        data: {
          name: entry.name,
          imageUrl: unsplashUrl(entry.unsplashId),
          stock: faker.number.int({ min: 5, max: 500 }),
          price: randomPriceIDR(),
        },
      }),
    ),
  );

  const INVOICE_COUNT = 250;
  console.log(`  creating ${INVOICE_COUNT} invoices over the last 6 months...`);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  for (let i = 0; i < INVOICE_COUNT; i++) {
    const lineCount = faker.number.int({ min: 1, max: 5 });
    const chosen = faker.helpers.arrayElements(products, lineCount);
    const items = chosen.map((product) => ({
      product,
      quantity: faker.number.int({ min: 1, max: 5 }),
    }));

    const totalAmount = items.reduce(
      (sum, { product, quantity }) => sum + product.price.toNumber() * quantity,
      0,
    );

    await prisma.invoice.create({
      data: {
        date: faker.date.between({ from: sixMonthsAgo, to: new Date() }),
        customerName: faker.person.fullName(),
        salespersonName: faker.person.fullName(),
        notes: faker.datatype.boolean({ probability: 0.4 }) ? faker.lorem.sentence() : null,
        totalAmount,
        items: {
          create: items.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
            unitPrice: product.price,
          })),
        },
      },
    });
  }

  console.log('✅ Seed complete');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
