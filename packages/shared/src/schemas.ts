import { z } from 'zod';
import { InvoiceIdSchema, InvoiceItemIdSchema, ProductIdSchema } from './ids.js';

export const ProductSchema = z.object({
  id: ProductIdSchema,
  name: z.string().min(1).max(255),
  imageUrl: z.string().url().max(1024),
  stock: z.number().int().nonnegative(),
  price: z.number().nonnegative(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Product = z.infer<typeof ProductSchema>;

export const InvoiceItemSchema = z.object({
  id: InvoiceItemIdSchema,
  invoiceId: InvoiceIdSchema,
  productId: ProductIdSchema,
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
  createdAt: z.coerce.date(),
});
export type InvoiceItem = z.infer<typeof InvoiceItemSchema>;

export const InvoiceSchema = z.object({
  id: InvoiceIdSchema,
  date: z.coerce.date(),
  customerName: z.string().min(1).max(255),
  salespersonName: z.string().min(1).max(255),
  notes: z.string().max(5000).nullable(),
  totalAmount: z.number().nonnegative(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  items: z.array(InvoiceItemSchema).optional(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const CreateInvoiceItemInputSchema = z.object({
  productId: ProductIdSchema,
  quantity: z.number().int().positive(),
});
export type CreateInvoiceItemInput = z.infer<typeof CreateInvoiceItemInputSchema>;

export const CreateInvoiceInputSchema = z.object({
  date: z.coerce.date(),
  customerName: z.string().trim().min(1).max(255),
  salespersonName: z.string().trim().min(1).max(255),
  notes: z.string().trim().max(5000).nullable().optional(),
  items: z.array(CreateInvoiceItemInputSchema).min(1, 'Invoice must have at least one line item'),
});
export type CreateInvoiceInput = z.infer<typeof CreateInvoiceInputSchema>;

export const RevenueGranularitySchema = z.enum(['day', 'week', 'month']);
export type RevenueGranularity = z.infer<typeof RevenueGranularitySchema>;

export const RevenueBucketSchema = z.object({
  bucket: z.string(),
  revenue: z.number().nonnegative(),
});
export type RevenueBucket = z.infer<typeof RevenueBucketSchema>;
