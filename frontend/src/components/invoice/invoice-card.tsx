'use client';

import type { Invoice } from '@widatech/shared';
import { motion } from 'framer-motion';
import { Receipt, User } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format';

interface InvoiceCardProps {
  invoice: Invoice;
}

const ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.18, ease: 'easeOut' } },
} as const;

function formatInvoiceDate(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function InvoiceCard({ invoice }: InvoiceCardProps) {
  const lineCount = invoice.items?.length ?? 0;

  return (
    <motion.div variants={ITEM_VARIANTS}>
      <Card className="h-full transition-colors hover:border-foreground/20">
        <CardHeader className="space-y-1 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-medium leading-tight">{invoice.customerName}</h3>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span className="truncate">{invoice.salespersonName}</span>
              </p>
            </div>
            <time
              dateTime={new Date(invoice.date).toISOString()}
              className="shrink-0 font-mono text-[11px] uppercase tracking-wide text-muted-foreground"
            >
              {formatInvoiceDate(invoice.date)}
            </time>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-baseline justify-between border-t pt-3">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Receipt className="h-3 w-3" />
              {lineCount} line{lineCount === 1 ? '' : 's'}
            </span>
            <span className="font-mono text-lg font-semibold tracking-tight">
              {formatCurrency(invoice.totalAmount)}
            </span>
          </div>
          {invoice.notes ? (
            <p className="line-clamp-2 text-xs italic text-muted-foreground">
              &ldquo;{invoice.notes}&rdquo;
            </p>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}
