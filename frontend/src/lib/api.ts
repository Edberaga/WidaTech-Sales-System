import type {
  CreateInvoiceInput,
  Invoice,
  Product,
  RevenueBucket,
  RevenueGranularity,
} from '@widatech/shared';
import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
  error?: unknown;
  code?: string;
}

export interface InvoicePage {
  data: Invoice[];
  nextCursor: string | null;
}

export async function searchProducts(q: string, limit = 10): Promise<Product[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const res = await apiClient.get<ApiEnvelope<Product[]>>('/api/products', {
    params: { q: trimmed, limit },
  });
  return res.data.data;
}

export async function listInvoices({
  cursor,
  limit = 10,
}: { cursor?: string | null; limit?: number } = {}): Promise<InvoicePage> {
  const params: Record<string, string | number> = { limit };
  if (cursor) params.cursor = cursor;
  const res = await apiClient.get<ApiEnvelope<Invoice[]> & { nextCursor: string | null }>(
    '/api/invoices',
    { params },
  );
  return { data: res.data.data, nextCursor: res.data.nextCursor };
}

export async function createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
  const payload = {
    ...input,
    date: input.date instanceof Date ? input.date.toISOString() : input.date,
  };
  const res = await apiClient.post<ApiEnvelope<Invoice>>('/api/invoices', payload);
  return res.data.data;
}

export async function fetchRevenue({
  granularity,
  from,
  to,
}: {
  granularity: RevenueGranularity;
  from?: Date;
  to?: Date;
}): Promise<RevenueBucket[]> {
  const params: Record<string, string> = { granularity };
  if (from) params.from = from.toISOString();
  if (to) params.to = to.toISOString();
  const res = await apiClient.get<ApiEnvelope<RevenueBucket[]>>('/api/invoices/revenue', {
    params,
  });
  return res.data.data;
}
