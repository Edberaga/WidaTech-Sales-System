'use client';

import { useQuery } from '@tanstack/react-query';
import type { RevenueGranularity } from '@widatech/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, TrendingUp } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fetchRevenue } from '@/lib/api';
import { formatCurrency } from '@/lib/format';

const POLL_INTERVAL_MS = 15_000;

export function Dashboard() {
  const [granularity, setGranularity] = useState<RevenueGranularity>('day');
  const [panned, setPanned] = useState(false);
  const jumpRef = useRef<(() => void) | null>(null);

  const {
    data = [],
    isLoading,
    isError,
    error,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ['revenue', granularity],
    queryFn: () => fetchRevenue({ granularity }),
    refetchInterval: POLL_INTERVAL_MS,
  });

  const totals = useMemo(() => {
    const sum = data.reduce((acc, b) => acc + b.revenue, 0);
    const peak = data.reduce<{ bucket: string; revenue: number } | null>((best, b) => {
      if (!best || b.revenue > best.revenue) return b;
      return best;
    }, null);
    return { sum, peak, buckets: data.length };
  }, [data]);

  const handleJumpLatest = useCallback(() => {
    jumpRef.current?.();
  }, []);

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <Tabs
            value={granularity}
            onValueChange={(v) => {
              setGranularity(v as RevenueGranularity);
              setPanned(false);
            }}
          >
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className="relative flex h-2 w-2 items-center justify-center"
              aria-label="Live polling every 15 seconds"
            >
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="font-mono">polling · 15s</span>
            {lastUpdated && (
              <span className="font-mono text-muted-foreground/70">· {lastUpdated}</span>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total revenue" value={formatCurrency(totals.sum)} mono />
        <SummaryCard
          label={`Peak ${granularity}`}
          value={totals.peak ? formatCurrency(totals.peak.revenue) : '—'}
          sub={totals.peak?.bucket ?? ''}
          mono
        />
        <SummaryCard label="Buckets" value={String(totals.buckets)} mono />
      </div>

      <Card className="relative overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          {isLoading ? (
            <div className="flex h-[420px] items-center justify-center">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading revenue…
              </span>
            </div>
          ) : isError ? (
            <div className="flex h-[420px] items-center justify-center text-sm text-destructive">
              Failed to load revenue: {error instanceof Error ? error.message : 'Unknown error'}
            </div>
          ) : data.length === 0 ? (
            <div className="flex h-[420px] flex-col items-center justify-center gap-3 text-center">
              <TrendingUp className="h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm text-muted-foreground">
                No revenue data in this period. Create invoices to see the chart.
              </p>
            </div>
          ) : (
            <RevenueChart
              data={data}
              onPannedChange={setPanned}
              registerJumpToLatest={(fn) => {
                jumpRef.current = fn;
              }}
            />
          )}
          <AnimatePresence>
            {panned && !isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.15 }}
                className="absolute bottom-6 right-6"
              >
                <Button size="sm" variant="default" onClick={handleJumpLatest}>
                  <ArrowRight className="h-3.5 w-3.5" />
                  Jump to latest
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  mono,
}: {
  label: string;
  value: string;
  sub?: string;
  mono?: boolean;
}) {
  return (
    <Card>
      <CardContent className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p
          className={
            mono
              ? 'font-mono text-2xl font-semibold tracking-tight'
              : 'text-2xl font-semibold tracking-tight'
          }
        >
          {value}
        </p>
        {sub && <p className="font-mono text-[11px] text-muted-foreground/70">{sub}</p>}
      </CardContent>
    </Card>
  );
}
