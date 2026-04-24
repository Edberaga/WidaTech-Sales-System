import { asInvoiceId, CreateInvoiceInputSchema, RevenueGranularitySchema } from '@widatech/shared';
import { Router, type Router as ExpressRouter } from 'express';
import { z } from 'zod';
import type { IInvoiceRepository } from '../domain/repositories.js';

const listQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const revenueQuerySchema = z.object({
  granularity: RevenueGranularitySchema.default('day'),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export function buildInvoiceRouter(invoiceRepository: IInvoiceRepository): ExpressRouter {
  const router = Router();

  router.get('/revenue', async (req, res, next) => {
    try {
      const parsed = revenueQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: parsed.error.flatten() });
        return;
      }
      const data = await invoiceRepository.aggregateRevenue(parsed.data);
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      const parsed = listQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: parsed.error.flatten() });
        return;
      }
      const { cursor, limit } = parsed.data;
      const result = await invoiceRepository.findPaginated({
        cursor: cursor ? asInvoiceId(cursor) : null,
        limit,
      });
      res.json({ ok: true, data: result.data, nextCursor: result.nextCursor });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const parsed = CreateInvoiceInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: parsed.error.flatten() });
        return;
      }
      const invoice = await invoiceRepository.create(parsed.data);
      res.status(201).json({ ok: true, data: invoice });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
