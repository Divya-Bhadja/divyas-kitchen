import Link from 'next/link';
import { ShoppingBag, CalendarCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function OrderingSection() {
  return (
    <section className="py-12 px-4">
      <div className="mx-auto max-w-4xl">
        <h2 className="font-[family-name:var(--font-heading)] text-2xl text-primary text-center mb-2">How Would You Like to Order?</h2>
        <p className="text-sm text-muted text-center mb-8">Choose the option that fits your routine best.</p>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Single Order */}
          <div className="rounded-lg border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-cream p-2.5">
                <ShoppingBag className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-[family-name:var(--font-heading)] text-lg text-primary">Order Once</h3>
            </div>
            <p className="text-sm text-muted">Pick your favourite salads, choose a serving date, and place a one-time pre-order.</p>
            <ul className="text-xs text-muted space-y-1">
              <li>· Select multiple salads and quantities</li>
              <li>· Choose a date 2–5 days ahead</li>
              <li>· Pay via UPI</li>
            </ul>
            <Link href="/checkout">
              <Button variant="secondary" className="w-full">Place an Order</Button>
            </Link>
          </div>

          {/* Subscription */}
          <div className="rounded-lg border-2 border-accent bg-surface p-6 space-y-4 relative">
            <span className="absolute -top-3 left-4 bg-accent text-white text-xs font-medium px-2.5 py-0.5 rounded-full">Recommended</span>
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-accent/10 p-2.5">
                <CalendarCheck className="h-5 w-5 text-accent" />
              </div>
              <h3 className="font-[family-name:var(--font-heading)] text-lg text-primary">Weekly Subscription</h3>
            </div>
            <p className="text-sm text-body font-medium">6 Fresh Meals · Monday to Saturday</p>
            <p className="text-sm text-muted">Get a fresh salad every day. Choose a different salad for each day of the week.</p>
            <ul className="text-xs text-muted space-y-1">
              <li>· 6 meals per week, your choice each day</li>
              <li>· Starts next Monday</li>
              <li>· Change meals up to 2 days ahead</li>
            </ul>
            <Link href="/subscription">
              <Button className="w-full">Start Subscription</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
