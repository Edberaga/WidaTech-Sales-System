import { FileText, LineChart, Plus } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <header className="mb-12">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          WidaTech · Invoice module
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Record and review sales.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground">
          A small invoicing app built for the WidaTech Senior Backend (MERN) technical challenge.
          Sections below cover the three required features.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="transition-colors hover:border-foreground/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create invoice
            </CardTitle>
            <CardDescription>
              Section 1 — Add a new invoice with product autocomplete and line items.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/invoices/new" className={buttonVariants({ variant: 'default' })}>
              Open form
            </Link>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-foreground/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Browse invoices
            </CardTitle>
            <CardDescription>Section 2 — Infinite-scroll feed of recent invoices.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/invoices" className={buttonVariants({ variant: 'outline' })}>
              Open list
            </Link>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-foreground/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="h-5 w-5" />
              Revenue dashboard
            </CardTitle>
            <CardDescription>
              Section 3 — Time-series chart with pan, zoom, and live polling.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
              Open chart
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
