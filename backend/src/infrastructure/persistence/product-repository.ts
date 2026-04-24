import type { Prisma, PrismaClient, Product as PrismaProduct } from '@prisma/client';
import { asProductId, type Product, type ProductId } from '@widatech/shared';
import type { IProductRepository, ProductSearchOptions } from '../../domain/repositories.js';

export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: ProductId): Promise<Product | null> {
    const row = await this.prisma.product.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findManyByIds(ids: ProductId[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({ where: { id: { in: ids } } });
    return rows.map((row) => this.toDomain(row));
  }

  async search({ query, limit = 10 }: ProductSearchOptions): Promise<Product[]> {
    const where: Prisma.ProductWhereInput = {
      name: { contains: query },
    };
    const rows = await this.prisma.product.findMany({
      where,
      take: limit,
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  private toDomain(row: PrismaProduct): Product {
    return {
      id: asProductId(row.id),
      name: row.name,
      imageUrl: row.imageUrl,
      stock: row.stock,
      price: row.price.toNumber(),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
