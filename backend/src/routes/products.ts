import { Router, type Router as ExpressRouter } from 'express';
import { z } from 'zod';
import type { IProductRepository } from '../domain/repositories.js';

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export function buildProductRouter(productRepository: IProductRepository): ExpressRouter {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const parsed = searchQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: parsed.error.flatten() });
        return;
      }
      const { q, limit } = parsed.data;
      const data = q ? await productRepository.search({ query: q, limit }) : [];
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
