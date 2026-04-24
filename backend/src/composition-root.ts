import type { IInvoiceRepository, IProductRepository } from './domain/repositories.js';
import { PrismaInvoiceRepository } from './infrastructure/persistence/invoice-repository.js';
import { getPrismaClient } from './infrastructure/persistence/prisma-client.js';
import { PrismaProductRepository } from './infrastructure/persistence/product-repository.js';

export interface Dependencies {
  productRepository: IProductRepository;
  invoiceRepository: IInvoiceRepository;
}

export function composeDependencies(): Dependencies {
  const prisma = getPrismaClient();
  return {
    productRepository: new PrismaProductRepository(prisma),
    invoiceRepository: new PrismaInvoiceRepository(prisma),
  };
}
