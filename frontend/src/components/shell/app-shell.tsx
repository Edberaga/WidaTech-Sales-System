'use client';

import { FilePlus2, FileText, Home as HomeIcon, LineChart } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: typeof HomeIcon;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: HomeIcon, exact: true },
  { href: '/invoices/new', label: 'New invoice', icon: FilePlus2 },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/dashboard', label: 'Dashboard', icon: LineChart },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden shrink-0 border-r lg:flex lg:w-60 lg:flex-col">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/" className="font-mono text-xs uppercase tracking-widest">
            WidaTech
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  active
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-4 font-mono text-[11px] leading-relaxed text-muted-foreground/70">
          Invoice module · v0.1
          <br />
          MERN technical challenge
        </div>
      </aside>

      {/* Mobile top nav */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/80 px-4 backdrop-blur lg:hidden">
        <Link href="/" className="font-mono text-xs uppercase tracking-widest">
          WidaTech
        </Link>
        <nav className="flex items-center gap-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-md transition-colors',
                  active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
