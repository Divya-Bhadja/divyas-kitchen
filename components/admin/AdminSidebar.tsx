'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, ChefHat, ShoppingCart, CalendarCheck, RefreshCw,
  UtensilsCrossed, Gauge, Users, CreditCard, BarChart3, Settings, X, Menu
} from 'lucide-react';
import { useState } from 'react';

const links = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/kitchen', label: 'Kitchen Prep', icon: ChefHat },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: CalendarCheck },
  { href: '/admin/renewals', label: 'Renewals', icon: RefreshCw },
  { href: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
  { href: '/admin/capacity', label: 'Capacity', icon: Gauge },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminSidebar({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <Link href="/admin" className="font-[family-name:var(--font-heading)] text-lg text-primary">Admin Panel</Link>
      </div>
      <div className="flex-1 py-2 overflow-auto">
        {links.map(link => {
          const active = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}
              className={cn(
                'flex items-center gap-2.5 px-4 py-2 text-sm transition-colors',
                active ? 'bg-accent/10 text-accent font-medium' : 'text-body hover:bg-surface'
              )}>
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </div>
      <div className="p-4 border-t border-border">
        <p className="text-xs text-muted truncate">{adminEmail}</p>
        <Link href="/" className="text-xs text-accent hover:underline mt-1 block">← Back to Site</Link>
      </div>
    </nav>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button onClick={() => setOpen(!open)} className="md:hidden fixed top-3 left-3 z-50 p-2 bg-surface border border-border rounded-md">
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile overlay */}
      {open && <div className="md:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} />}

      {/* Sidebar */}
      <aside className={cn(
        'fixed md:static z-40 top-0 left-0 h-full w-56 bg-cream border-r border-border transition-transform',
        open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      )}>
        {nav}
      </aside>
    </>
  );
}
