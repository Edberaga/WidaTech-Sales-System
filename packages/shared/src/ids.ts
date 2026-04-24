import { z } from 'zod';

export const ProductIdSchema = z.string().uuid().brand<'ProductId'>();
export type ProductId = z.infer<typeof ProductIdSchema>;

export const InvoiceIdSchema = z.string().uuid().brand<'InvoiceId'>();
export type InvoiceId = z.infer<typeof InvoiceIdSchema>;

export const InvoiceItemIdSchema = z.string().uuid().brand<'InvoiceItemId'>();
export type InvoiceItemId = z.infer<typeof InvoiceItemIdSchema>;

export const asProductId = (value: string): ProductId => ProductIdSchema.parse(value);
export const asInvoiceId = (value: string): InvoiceId => InvoiceIdSchema.parse(value);
export const asInvoiceItemId = (value: string): InvoiceItemId => InvoiceItemIdSchema.parse(value);
