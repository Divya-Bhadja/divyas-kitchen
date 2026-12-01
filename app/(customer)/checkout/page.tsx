'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/lib/utils';
import { Minus, Plus, Calendar, AlertTriangle } from 'lucide-react';
import type { MenuItem } from '@prisma/client';
import type { CapacityInfo } from '@/types';

export default function CheckoutPage() {
  const router = useRouter();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [eligibleDates, setEligibleDates] = useState<CapacityInfo[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/menu').then(r => r.json()),
      fetch('/api/capacity').then(r => r.json()),
    ]).then(([menuRes, capRes]) => {
      if (menuRes.success) setMenuItems(menuRes.data);
      if (capRes.success) {
        setEligibleDates(capRes.data);
        if (capRes.data.length > 0 && capRes.data[0].isAvailable) {
          setSelectedDate(capRes.data[0].date);
        }
      }
      setLoading(false);
    });
  }, []);

  const selectedCapacity = eligibleDates.find(d => d.date === selectedDate);
  const totalQuantity = Object.values(cart).reduce((s, q) => s + q, 0);
  const totalAmount = menuItems.reduce((sum, item) => sum + (cart[item.id] || 0) * item.priceInPaise, 0);

  const updateQuantity = useCallback((itemId: string, delta: number) => {
    setCart(prev => {
      const current = prev[itemId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const { [itemId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [itemId]: next };
    });
  }, []);

  const handleSubmit = async () => {
    if (!selectedDate || totalQuantity === 0) return;
    setSubmitting(true);
    setError('');

    try {
      const items = Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([menuItemId, quantity]) => ({ menuItemId, quantity }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ servingDate: selectedDate, items }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/orders?new=${data.data.orderId}`);
      } else {
        setError(data.error || 'Failed to place order');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-muted">Loading menu...</div>;
  }

  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Place Your Order</h1>

        {/* Date Selection */}
        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-primary">Select Serving Date</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {eligibleDates.map(d => (
              <button
                key={d.date}
                onClick={() => { setSelectedDate(d.date); setError(''); }}
                disabled={!d.isAvailable}
                className={`px-4 py-2 rounded-md text-sm border transition-colors ${
                  selectedDate === d.date
                    ? 'border-accent bg-accent text-white'
                    : d.isAvailable
                    ? 'border-border bg-cream text-body hover:border-accent'
                    : 'border-border bg-border/30 text-muted cursor-not-allowed'
                }`}
              >
                {formatDateLabel(d.date)}
                {d.isAvailable ? (
                  <span className="block text-xs mt-0.5 opacity-80">{d.remainingBowls} left</span>
                ) : (
                  <span className="block text-xs mt-0.5">Fully claimed</span>
                )}
              </button>
            ))}
          </div>
          {eligibleDates.length === 0 && (
            <p className="text-sm text-muted">No eligible serving dates available. Orders require 2–5 days advance notice.</p>
          )}
        </Card>

        {/* Menu Items */}
        {selectedDate && (
          <Card className="mb-6">
            <h2 className="text-sm font-semibold text-primary mb-4">Select Your Salads</h2>
            {selectedCapacity && selectedCapacity.remainingBowls <= 5 && selectedCapacity.remainingBowls > 0 && (
              <div className="flex items-center gap-2 mb-3 text-xs text-warning">
                <AlertTriangle className="h-3.5 w-3.5" />
                Only {selectedCapacity.remainingBowls} Fresh Bowls Remaining
              </div>
            )}
            <div className="space-y-3">
              {menuItems.filter(i => i.isAvailable).map(item => {
                const qty = cart[item.id] || 0;
                return (
                  <div key={item.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-primary">{item.name}</p>
                      <p className="text-xs text-muted">{formatPrice(item.priceInPaise)} · {item.servingSizeMl}ml</p>
                      {item.allergens.length > 0 && (
                        <div className="flex gap-1 mt-1">{item.allergens.map(a => <Badge key={a} variant="warning">{a}</Badge>)}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <button onClick={() => updateQuantity(item.id, -1)} disabled={qty === 0}
                        className="h-7 w-7 rounded border border-border flex items-center justify-center disabled:opacity-30">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">{qty}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}
                        disabled={selectedCapacity ? totalQuantity >= selectedCapacity.remainingBowls : false}
                        className="h-7 w-7 rounded border border-border flex items-center justify-center disabled:opacity-30">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Order Summary & Payment */}
        {totalQuantity > 0 && (
          <Card className="mb-6">
            <h2 className="text-sm font-semibold text-primary mb-3">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted">
                <span>Serving Date</span>
                <span>{formatDateLabel(selectedDate)}</span>
              </div>
              {Object.entries(cart).filter(([,q]) => q > 0).map(([id, qty]) => {
                const item = menuItems.find(m => m.id === id)!;
                return (
                  <div key={id} className="flex justify-between">
                    <span>{item.name} × {qty}</span>
                    <span>{formatPrice(item.priceInPaise * qty)}</span>
                  </div>
                );
              })}
              <div className="flex justify-between font-semibold text-primary pt-2 border-t border-border">
                <span>Total ({totalQuantity} bowls)</span>
                <span>{formatPrice(totalAmount)}</span>
              </div>
            </div>

            {/* UPI Payment */}
            <div className="mt-5 p-4 bg-cream rounded-md border border-border">
              <h3 className="text-sm font-semibold text-primary mb-2">Payment via UPI</h3>
              <div className="flex justify-center my-3">
                <div className="w-36 h-36 bg-surface border border-border rounded-lg flex items-center justify-center text-xs text-muted">
                  UPI QR Code
                </div>
              </div>
              <ol className="text-xs text-muted space-y-1 list-decimal list-inside">
                <li>Scan the QR code or use your UPI app</li>
                <li>Pay {formatPrice(totalAmount)}</li>
                <li>Submit your order below</li>
                <li>Payment will be verified by our team</li>
              </ol>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-danger/10 border border-danger/20 rounded-md text-sm text-danger">{error}</div>
            )}

            <Button className="w-full mt-4" size="lg" onClick={handleSubmit} loading={submitting} disabled={submitting}>
              Submit Order — {formatPrice(totalAmount)}
            </Button>
            <p className="text-[10px] text-muted text-center mt-2">Your order will be confirmed after payment verification.</p>
          </Card>
        )}
      </div>
    </div>
  );
}
