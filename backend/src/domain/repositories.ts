import type {
  CreateInvoiceInput,
  Invoice,
  InvoiceId,
  Product,
  ProductId,
  RevenueBucket,
  RevenueGranularity,
} from '@widatech/shared';

export interface ProductSearchOptions {
  query: string;
  limit?: number;
}

export interface IProductRepository {
  findById(id: ProductId): Promise<Product | null>;
  findManyByIds(ids: ProductId[]): Promise<Product[]>;
  search(opts: ProductSearchOptions): Promise<Product[]>;
}

export interface PaginationOptions {
  cursor?: InvoiceId | null;
  limit?: number;
}

export interface PaginatedInvoices {
  data: Invoice[];
  nextCursor: InvoiceId | null;
}

export interface RevenueAggregationOptions {
  granularity: RevenueGranularity;
  from?: Date;
  to?: Date;
}

export interface IInvoiceRepository {
  findById(id: InvoiceId): Promise<Invoice | null>;
  create(input: CreateInvoiceInput): Promise<Invoice>;
  findPaginated(opts: PaginationOptions): Promise<PaginatedInvoices>;
  aggregateRevenue(opts: RevenueAggregationOptions): Promise<RevenueBucket[]>;
}
