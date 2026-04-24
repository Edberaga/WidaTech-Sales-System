import {
  asInvoiceId,
  asInvoiceItemId,
  asProductId,
  type CreateInvoiceInput,
  type Invoice,
  type InvoiceId,
  type Product,
  type ProductId,
  type RevenueBucket,
} from '@widatech/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import type { Dependencies } from '../src/composition-root.js';
import { NotFoundError } from '../src/domain/errors.js';
import type {
  IInvoiceRepository,
  IProductRepository,
  PaginatedInvoices,
  PaginationOptions,
  ProductSearchOptions,
  RevenueAggregationOptions,
} from '../src/domain/repositories.js';

const PRODUCT_A: Product = {
  id: asProductId(crypto.randomUUID()),
  name: 'Keyboard',
  imageUrl: 'https://example.com/k.jpg',
  stock: 10,
  price: 500_000,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const PRODUCT_B: Product = {
  id: asProductId(crypto.randomUUID()),
  name: 'Mouse',
  imageUrl: 'https://example.com/m.jpg',
  stock: 20,
  price: 250_000,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const CATALOG: Product[] = [PRODUCT_A, PRODUCT_B];

class FakeProductRepository implements IProductRepository {
  async findById(id: ProductId): Promise<Product | null> {
    return CATALOG.find((p) => p.id === id) ?? null;
  }
  async findManyByIds(ids: ProductId[]): Promise<Product[]> {
    return CATALOG.filter((p) => ids.includes(p.id));
  }
  async search({ query, limit = 10 }: ProductSearchOptions): Promise<Product[]> {
    const q = query.toLowerCase();
    return CATALOG.filter((p) => p.name.toLowerCase().includes(q)).slice(0, limit);
  }
}

class FakeInvoiceRepository implements IInvoiceRepository {
  created: Invoice[] = [];

  async findById(id: InvoiceId): Promise<Invoice | null> {
    return this.created.find((inv) => inv.id === id) ?? null;
  }

  async create(input: CreateInvoiceInput): Promise<Invoice> {
    let total = 0;
    const items = input.items.map((item) => {
      const product = CATALOG.find((p) => p.id === item.productId);
      if (!product) throw new NotFoundError('Product', item.productId);
      total += product.price * item.quantity;
      return {
        id: asInvoiceItemId(crypto.randomUUID()),
        invoiceId: asInvoiceId(crypto.randomUUID()),
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        createdAt: new Date(),
      };
    });
    const invoice: Invoice = {
      id: asInvoiceId(crypto.randomUUID()),
      date: input.date,
      customerName: input.customerName,
      salespersonName: input.salespersonName,
      notes: input.notes ?? null,
      totalAmount: total,
      createdAt: new Date(),
      updatedAt: new Date(),
      items,
    };
    this.created.push(invoice);
    return invoice;
  }

  async findPaginated(_opts: PaginationOptions): Promise<PaginatedInvoices> {
    return { data: this.created, nextCursor: null };
  }
  async aggregateRevenue(opts: RevenueAggregationOptions): Promise<RevenueBucket[]> {
    return [
      { bucket: '2026-04-01', revenue: 1_000_000 },
      { bucket: '2026-04-02', revenue: 500_000 },
      { bucket: `from-${opts.granularity}`, revenue: 0 },
    ];
  }
}

function buildTestApp(): { app: ReturnType<typeof buildApp>; invoiceRepo: FakeInvoiceRepository } {
  const invoiceRepo = new FakeInvoiceRepository();
  const deps: Dependencies = {
    productRepository: new FakeProductRepository(),
    invoiceRepository: invoiceRepo,
  };
  return { app: buildApp(deps), invoiceRepo };
}

describe('POST /api/invoices', () => {
  let context: ReturnType<typeof buildTestApp>;
  beforeEach(() => {
    context = buildTestApp();
  });

  it('creates an invoice and returns it (happy path)', async () => {
    const body = {
      date: new Date('2026-04-20').toISOString(),
      customerName: 'Ada Lovelace',
      salespersonName: 'Grace Hopper',
      notes: 'Rush order',
      items: [
        { productId: PRODUCT_A.id, quantity: 2 },
        { productId: PRODUCT_B.id, quantity: 1 },
      ],
    };

    const res = await request(context.app).post('/api/invoices').send(body);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.customerName).toBe('Ada Lovelace');
    expect(res.body.data.totalAmount).toBe(500_000 * 2 + 250_000 * 1);
    expect(res.body.data.items).toHaveLength(2);
    expect(context.invoiceRepo.created).toHaveLength(1);
  });

  it('rejects a body missing required fields (400)', async () => {
    const res = await request(context.app).post('/api/invoices').send({
      customerName: 'Ada',
      items: [],
    });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBeDefined();
  });

  it('rejects a body with zero line items (400)', async () => {
    const res = await request(context.app).post('/api/invoices').send({
      date: new Date().toISOString(),
      customerName: 'Ada',
      salespersonName: 'Grace',
      items: [],
    });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  it('returns 404 when a referenced product does not exist', async () => {
    const res = await request(context.app)
      .post('/api/invoices')
      .send({
        date: new Date().toISOString(),
        customerName: 'Ada',
        salespersonName: 'Grace',
        items: [{ productId: crypto.randomUUID(), quantity: 1 }],
      });

    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('accepts null notes', async () => {
    const res = await request(context.app)
      .post('/api/invoices')
      .send({
        date: new Date().toISOString(),
        customerName: 'Ada',
        salespersonName: 'Grace',
        notes: null,
        items: [{ productId: PRODUCT_A.id, quantity: 1 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.notes).toBeNull();
  });

  it('rejects zero or negative quantity', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .post('/api/invoices')
      .send({
        date: new Date().toISOString(),
        customerName: 'Ada',
        salespersonName: 'Grace',
        items: [{ productId: PRODUCT_A.id, quantity: 0 }],
      });
    expect(res.status).toBe(400);
  });

  it('rejects a customer name with only whitespace', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .post('/api/invoices')
      .send({
        date: new Date().toISOString(),
        customerName: '   ',
        salespersonName: 'Grace',
        items: [{ productId: PRODUCT_A.id, quantity: 1 }],
      });
    expect(res.status).toBe(400);
  });

  it('rejects notes longer than 5000 characters', async () => {
    const { app } = buildTestApp();
    const longNotes = 'x'.repeat(5001);
    const res = await request(app)
      .post('/api/invoices')
      .send({
        date: new Date().toISOString(),
        customerName: 'Ada',
        salespersonName: 'Grace',
        notes: longNotes,
        items: [{ productId: PRODUCT_A.id, quantity: 1 }],
      });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/invoices/revenue', () => {
  it('returns bucketed revenue with default granularity (day)', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/invoices/revenue');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((b: { bucket: string }) => b.bucket === 'from-day')).toBe(true);
  });

  it('passes explicit granularity to the repository', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/invoices/revenue').query({ granularity: 'week' });
    expect(res.status).toBe(200);
    expect(res.body.data.some((b: { bucket: string }) => b.bucket === 'from-week')).toBe(true);
  });

  it('rejects invalid granularity', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/invoices/revenue').query({ granularity: 'year' });
    expect(res.status).toBe(400);
  });

  it('accepts ISO date range params', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .get('/api/invoices/revenue')
      .query({ granularity: 'month', from: '2026-01-01', to: '2026-12-31' });
    expect(res.status).toBe(200);
    expect(res.body.data.some((b: { bucket: string }) => b.bucket === 'from-month')).toBe(true);
  });
});

describe('GET /api/invoices', () => {
  it('returns a paginated list with ok envelope', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/invoices');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect('nextCursor' in res.body).toBe(true);
  });

  it('respects limit parameter bounds', async () => {
    const { app } = buildTestApp();
    const bad = await request(app).get('/api/invoices').query({ limit: 999 });
    expect(bad.status).toBe(400);

    const ok = await request(app).get('/api/invoices').query({ limit: 5 });
    expect(ok.status).toBe(200);
  });

  it('rejects a non-UUID cursor', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/invoices').query({ cursor: 'not-a-uuid' });
    expect(res.status).toBe(400);
  });
});
