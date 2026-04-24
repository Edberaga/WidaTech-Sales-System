import Link from 'next/link';
import { InvoiceForm } from '@/components/invoice/invoice-form';

export default function NewInvoicePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">New invoice</span>
      </nav>
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Create invoice</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Record a sale. Total is computed server-side when you submit.
        </p>
      </header>
      <InvoiceForm />
    </main>
  );
}
