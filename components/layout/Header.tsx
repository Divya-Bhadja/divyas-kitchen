'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, User, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface HeaderProps {
  user?: { name?: string | null; email?: string | null; image?: string | null } | null;
}

export function Header({ user }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        {/* Brand */}
        <Link href="/" className="font-[family-name:var(--font-heading)] text-xl text-primary tracking-tight">
          Divya&apos;s Kitchen
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-sm text-body hover:text-accent transition-colors">Menu</Link>
          {user && (
            <>
              <Link href="/orders" className="text-sm text-body hover:text-accent transition-colors">My Orders</Link>
              <Link href="/subscription" className="text-sm text-body hover:text-accent transition-colors">Subscription</Link>
              <Link href="/account" className="text-sm text-body hover:text-accent transition-colors">
                <span className="flex items-center gap-1"><User className="h-4 w-4" />{user.name?.split(' ')[0]}</span>
              </Link>
              <form action="/api/auth/signout" method="POST">
                <button type="submit" className="text-sm text-muted hover:text-accent transition-colors flex items-center gap-1">
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </form>
            </>
          )}
          {!user && (
            <Link href="/api/auth/signin">
              <Button size="sm">Sign In</Button>
            </Link>
          )}
        </nav>

        {/* Mobile Toggle */}
        <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-cream px-4 py-4 space-y-3">
          <Link href="/" className="block text-sm py-1" onClick={() => setMobileOpen(false)}>Menu</Link>
          {user ? (
            <>
              <Link href="/orders" className="block text-sm py-1" onClick={() => setMobileOpen(false)}>My Orders</Link>
              <Link href="/subscription" className="block text-sm py-1" onClick={() => setMobileOpen(false)}>Subscription</Link>
              <Link href="/account" className="block text-sm py-1" onClick={() => setMobileOpen(false)}>My Account</Link>
              <form action="/api/auth/signout" method="POST">
                <button type="submit" className="text-sm text-muted">Sign Out</button>
              </form>
            </>
          ) : (
            <Link href="/api/auth/signin">
              <Button size="sm" className="w-full">Sign In with Google</Button>
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
