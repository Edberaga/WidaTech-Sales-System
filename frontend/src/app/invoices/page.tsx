import { Plus } from 'lucide-react';
import Link from 'next/link';
import { InvoiceList } from '@/components/invoice/invoice-list';
import { buttonVariants } from '@/components/ui/button';

export default function InvoicesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Invoices</span>
      </nav>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Invoices</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sorted by most recent. Scroll to load more.
          </p>
        </div>
        <Link href="/invoices/new" className={buttonVariants({ variant: 'default' })}>
          <Plus className="h-4 w-4" />
          New invoice
        </Link>
      </header>
      <InvoiceList />
    </main>
  );
}
