import {
  asProductId,
  type CreateInvoiceInput,
  type Invoice,
  type InvoiceId,
  type Product,
  type ProductId,
  type RevenueBucket,
} from '@widatech/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import type { Dependencies } from '../src/composition-root.js';
import type {
  IInvoiceRepository,
  IProductRepository,
  PaginatedInvoices,
  PaginationOptions,
  ProductSearchOptions,
  RevenueAggregationOptions,
} from '../src/domain/repositories.js';

const mkProduct = (name: string): Product => ({
  id: asProductId(crypto.randomUUID()),
  name,
  imageUrl: 'https://example.com/img.jpg',
  stock: 10,
  price: 500_000,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const catalog: Product[] = [
  mkProduct('Apple iPhone 15'),
  mkProduct('Apple iPad Pro'),
  mkProduct('Samsung Galaxy S24'),
  mkProduct('Wireless Mouse'),
];

class FakeProductRepository implements IProductRepository {
  async findById(id: ProductId): Promise<Product | null> {
    return catalog.find((p) => p.id === id) ?? null;
  }
  async findManyByIds(ids: ProductId[]): Promise<Product[]> {
    return catalog.filter((p) => ids.includes(p.id));
  }
  async search({ query, limit = 10 }: ProductSearchOptions): Promise<Product[]> {
    const q = query.toLowerCase();
    return catalog.filter((p) => p.name.toLowerCase().includes(q)).slice(0, limit);
  }
}

class FakeInvoiceRepository implements IInvoiceRepository {
  async findById(_id: InvoiceId): Promise<Invoice | null> {
    return null;
  }
  async create(_input: CreateInvoiceInput): Promise<Invoice> {
    throw new Error('unused');
  }
  async findPaginated(_opts: PaginationOptions): Promise<PaginatedInvoices> {
    return { data: [], nextCursor: null };
  }
  async aggregateRevenue(_opts: RevenueAggregationOptions): Promise<RevenueBucket[]> {
    return [];
  }
}

const deps: Dependencies = {
  productRepository: new FakeProductRepository(),
  invoiceRepository: new FakeInvoiceRepository(),
};

const app = buildApp(deps);

describe('GET /api/products', () => {
  it('returns matching products for a query (case-insensitive)', async () => {
    const res = await request(app).get('/api/products').query({ q: 'apple' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data).toHaveLength(2);
    const names = res.body.data.map((p: { name: string }) => p.name);
    expect(names).toContain('Apple iPhone 15');
    expect(names).toContain('Apple iPad Pro');
  });

  it('respects the limit parameter', async () => {
    const res = await request(app).get('/api/products').query({ q: 'a', limit: 1 });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('returns empty array when no query is provided', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('rejects invalid limit values', async () => {
    const res = await request(app).get('/api/products').query({ q: 'a', limit: 999 });
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });
});

describe('GET /health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe('GET /api/products — case-insensitivity & whitespace', () => {
  it('matches regardless of search casing', async () => {
    const upper = await request(app).get('/api/products').query({ q: 'APPLE' });
    const lower = await request(app).get('/api/products').query({ q: 'apple' });
    const mixed = await request(app).get('/api/products').query({ q: 'ApPle' });
    expect(upper.body.data).toHaveLength(2);
    expect(lower.body.data).toHaveLength(2);
    expect(mixed.body.data).toHaveLength(2);
  });

  it('rejects a query that is only whitespace', async () => {
    // zod trims then fails min(1); whitespace-only becomes empty string.
    const res = await request(app).get('/api/products').query({ q: '   ' });
    expect(res.status).toBe(400);
  });

  it('matches on partial terms', async () => {
    const res = await request(app).get('/api/products').query({ q: 'wire' });
    expect(res.status).toBe(200);
    expect(res.body.data[0].name).toBe('Wireless Mouse');
  });
});
