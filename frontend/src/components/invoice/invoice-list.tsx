'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { listInvoices } from '@/lib/api';
import { InvoiceCard } from './invoice-card';

const STAGGER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
} as const;

function SkeletonGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="h-full">
          <CardContent className="space-y-3 p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex items-baseline justify-between border-t pt-3">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-5 w-24" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function InvoiceList() {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['invoices'],
      initialPageParam: null as string | null,
      queryFn: ({ pageParam }) => listInvoices({ cursor: pageParam, limit: 12 }),
      getNextPageParam: (last) => last.nextCursor,
    });

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  if (isLoading) {
    return <SkeletonGrid />;
  }

  if (isError) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex items-start gap-3 p-6">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <div>
            <p className="font-medium">Couldn&apos;t load invoices.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {error instanceof Error ? error.message : 'Unknown error'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const invoices = data?.pages.flatMap((page) => page.data) ?? [];

  if (invoices.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
          <Inbox className="h-8 w-8 text-muted-foreground/60" />
          <p className="text-sm text-muted-foreground">
            No invoices yet. Create one to see it appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        variants={STAGGER}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {invoices.map((invoice) => (
          <InvoiceCard key={invoice.id} invoice={invoice} />
        ))}
      </motion.div>

      <div ref={sentinelRef} className="flex justify-center py-6">
        {isFetchingNextPage ? (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading more...
          </span>
        ) : hasNextPage ? (
          <Button variant="ghost" size="sm" onClick={() => void fetchNextPage()}>
            Load more
          </Button>
        ) : (
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground/70">
            End of list · {invoices.length} invoice{invoices.length === 1 ? '' : 's'}
          </p>
        )}
      </div>
    </div>
  );
}
