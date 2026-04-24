import {
  Prisma,
  type Invoice as PrismaInvoice,
  type InvoiceItem as PrismaInvoiceItem,
  type PrismaClient,
} from '@prisma/client';
import {
  asInvoiceId,
  asInvoiceItemId,
  asProductId,
  type CreateInvoiceInput,
  type Invoice,
  type InvoiceId,
  type InvoiceItem,
} from '@widatech/shared';
import { NotFoundError } from '../../domain/errors.js';
import type {
  IInvoiceRepository,
  PaginatedInvoices,
  PaginationOptions,
  RevenueAggregationOptions,
} from '../../domain/repositories.js';
import type { RevenueBucket } from '@widatech/shared';

type InvoiceWithItems = PrismaInvoice & { items: PrismaInvoiceItem[] };

export class PrismaInvoiceRepository implements IInvoiceRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: InvoiceId): Promise<Invoice | null> {
    const row = await this.prisma.invoice.findUnique({
      where: { id },
      include: { items: true },
    });
    return row ? this.toDomain(row) : null;
  }

  async create(input: CreateInvoiceInput): Promise<Invoice> {
    return this.prisma.$transaction(async (tx) => {
      const productIds = input.items.map((item) => item.productId);
      const products = await tx.product.findMany({ where: { id: { in: productIds } } });
      const productMap = new Map(products.map((p) => [p.id, p]));

      const missing = productIds.find((id) => !productMap.has(id));
      if (missing) {
        throw new NotFoundError('Product', missing);
      }

      let totalAmount = 0;
      const itemsData = input.items.map((item) => {
        const product = productMap.get(item.productId);
        if (!product) throw new NotFoundError('Product', item.productId);
        const unitPrice = product.price.toNumber();
        totalAmount += unitPrice * item.quantity;
        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: product.price,
        };
      });

      const invoice = await tx.invoice.create({
        data: {
          date: input.date,
          customerName: input.customerName,
          salespersonName: input.salespersonName,
          notes: input.notes ?? null,
          totalAmount,
          items: { create: itemsData },
        },
        include: { items: true },
      });

      return this.toDomain(invoice);
    });
  }

  async findPaginated({ cursor, limit = 10 }: PaginationOptions): Promise<PaginatedInvoices> {
    const rows = await this.prisma.invoice.findMany({
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const last = pageRows[pageRows.length - 1];
    const nextCursor = hasMore && last ? asInvoiceId(last.id) : null;

    return {
      data: pageRows.map((row) => this.toDomain(row)),
      nextCursor,
    };
  }

  async aggregateRevenue({
    granularity,
    from,
    to,
  }: RevenueAggregationOptions): Promise<RevenueBucket[]> {
    const bucketExpr = {
      day: Prisma.raw("DATE_FORMAT(`date`, '%Y-%m-%d')"),
      week: Prisma.raw("DATE_FORMAT(DATE_SUB(`date`, INTERVAL WEEKDAY(`date`) DAY), '%Y-%m-%d')"),
      month: Prisma.raw("DATE_FORMAT(`date`, '%Y-%m-01')"),
    }[granularity];

    const fromClause = from ? Prisma.sql`AND \`date\` >= ${from}` : Prisma.empty;
    const toClause = to ? Prisma.sql`AND \`date\` <= ${to}` : Prisma.empty;

    const rows = await this.prisma.$queryRaw<Array<{ bucket: string; revenue: unknown }>>`
      SELECT ${bucketExpr} AS bucket, SUM(\`totalAmount\`) AS revenue
      FROM \`Invoice\`
      WHERE 1 = 1 ${fromClause} ${toClause}
      GROUP BY bucket
      ORDER BY bucket ASC
    `;

    return rows.map((row) => ({
      bucket: row.bucket,
      revenue: Number(row.revenue),
    }));
  }

  private toDomain(row: InvoiceWithItems): Invoice {
    return {
      id: asInvoiceId(row.id),
      date: row.date,
      customerName: row.customerName,
      salespersonName: row.salespersonName,
      notes: row.notes,
      totalAmount: row.totalAmount.toNumber(),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      items: row.items.map((item) => this.toDomainItem(item)),
    };
  }

  private toDomainItem(row: PrismaInvoiceItem): InvoiceItem {
    return {
      id: asInvoiceItemId(row.id),
      invoiceId: asInvoiceId(row.invoiceId),
      productId: asProductId(row.productId),
      quantity: row.quantity,
      unitPrice: row.unitPrice.toNumber(),
      createdAt: row.createdAt,
    };
  }
}
