import Link from 'next/link';
import { Dashboard } from '@/components/dashboard/dashboard';

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Dashboard</span>
      </nav>
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Revenue</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Live-polling chart grouped by day, week, or month. Drag to pan, scroll to zoom.
        </p>
      </header>
      <Dashboard />
    </main>
  );
}
