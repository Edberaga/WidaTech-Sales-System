import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import type { Dependencies } from './composition-root.js';
import { DomainError, NotFoundError } from './domain/errors.js';
import { buildInvoiceRouter } from './routes/invoices.js';
import { buildProductRouter } from './routes/products.js';

export function buildApp(deps: Dependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'widatech-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/products', buildProductRouter(deps.productRepository));
  app.use('/api/invoices', buildInvoiceRouter(deps.invoiceRepository));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof NotFoundError) {
      res.status(404).json({ ok: false, error: err.message, code: err.code });
      return;
    }
    if (err instanceof DomainError) {
      res.status(400).json({ ok: false, error: err.message, code: err.code });
      return;
    }
    console.error('[backend] unhandled error', err);
    res.status(500).json({ ok: false, error: 'Internal server error' });
  });

  return app;
}
