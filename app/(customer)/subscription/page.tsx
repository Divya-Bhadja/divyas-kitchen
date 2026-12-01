'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/lib/utils';
import { CalendarCheck } from 'lucide-react';
import type { MenuItem } from '@prisma/client';

interface MealSelection {
  servingDate: string;
  menuItemId: string;
  menuItem?: MenuItem;
}

export default function SubscriptionPage() {
  const router = useRouter();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [startMonday, setStartMonday] = useState('');
  const [weeklyPrice, setWeeklyPrice] = useState(0);
  const [meals, setMeals] = useState<MealSelection[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/menu').then(r => r.json()),
      fetch('/api/subscriptions?defaults=true').then(r => r.json()),
    ]).then(([menuRes, defaultsRes]) => {
      if (menuRes.success) setMenuItems(menuRes.data);
      if (defaultsRes.success) {
        setStartMonday(defaultsRes.data.startMonday);
        setWeeklyPrice(defaultsRes.data.weeklyPriceInPaise);
        setMeals(defaultsRes.data.meals.map((m: { servingDate: string; menuItemId: string; menuItem: MenuItem }) => ({
          servingDate: m.servingDate,
          menuItemId: m.menuItemId,
          menuItem: m.menuItem,
        })));
      }
      setLoading(false);
    });
  }, []);

  const handleMealChange = (index: number, menuItemId: string) => {
    setMeals(prev => prev.map((m, i) => {
      if (i !== index) return m;
      const menuItem = menuItems.find(mi => mi.id === menuItemId);
      return { ...m, menuItemId, menuItem };
    }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meals: meals.map(m => ({ servingDate: m.servingDate, menuItemId: m.menuItemId })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/subscription/manage?new=${data.data.subscriptionId}`);
      } else {
        setError(data.error || 'Failed to create subscription');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const dayName = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'long' });
  };

  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  if (loading) return <div className="py-20 text-center text-muted">Loading...</div>;

  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <CalendarCheck className="h-6 w-6 text-accent" />
          <div>
            <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary">Weekly Subscription</h1>
            <p className="text-sm text-muted">6 Fresh Meals · Monday to Saturday</p>
          </div>
        </div>

        {/* Start Date */}
        <Card className="mb-5">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-primary">Your subscription starts</p>
              <p className="text-xs text-muted mt-0.5">Every new subscription begins on Monday</p>
            </div>
            <Badge variant="accent">{formatDateLabel(startMonday)}</Badge>
          </div>
        </Card>

        {/* Meal Selections */}
        <Card className="mb-5">
          <h2 className="text-sm font-semibold text-primary mb-4">Choose Your Meals</h2>
          <p className="text-xs text-muted mb-4">We&apos;ve set a default salad for each day. Feel free to change any of them.</p>
          <div className="space-y-3">
            {meals.map((meal, index) => (
              <div key={meal.servingDate} className="flex items-center gap-3 py-3 border-b border-border last:border-0">
                <div className="w-20 flex-shrink-0">
                  <p className="text-sm font-medium text-primary">{dayName(meal.servingDate)}</p>
                  <p className="text-[10px] text-muted">{formatDateLabel(meal.servingDate)}</p>
                </div>
                <select
                  value={meal.menuItemId}
                  onChange={e => handleMealChange(index, e.target.value)}
                  className="flex-1 rounded-md border border-border bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {menuItems.filter(mi => mi.isAvailable).map(mi => (
                    <option key={mi.id} value={mi.id}>{mi.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </Card>

        {/* Summary & Payment */}
        <Card>
          <h2 className="text-sm font-semibold text-primary mb-3">Subscription Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Start Date</span><span>{formatDateLabel(startMonday)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Meals</span><span>6 (Mon–Sat)</span></div>
            <div className="flex justify-between font-semibold text-primary pt-2 border-t border-border">
              <span>Weekly Price</span>
              <span>{formatPrice(weeklyPrice)}</span>
            </div>
          </div>

          {/* UPI Payment */}
          <div className="mt-5 p-4 bg-cream rounded-md border border-border">
            <h3 className="text-sm font-semibold text-primary mb-2">Payment via UPI</h3>
            <div className="flex justify-center my-3">
              <div className="w-36 h-36 bg-surface border border-border rounded-lg flex items-center justify-center text-xs text-muted">UPI QR Code</div>
            </div>
            <ol className="text-xs text-muted space-y-1 list-decimal list-inside">
              <li>Scan the QR code or use your UPI app</li>
              <li>Pay {formatPrice(weeklyPrice)}</li>
              <li>Submit your subscription request below</li>
              <li>Your subscription activates after payment verification</li>
            </ol>
          </div>

          {error && <div className="mt-3 p-3 bg-danger/10 border border-danger/20 rounded-md text-sm text-danger">{error}</div>}

          <Button className="w-full mt-4" size="lg" onClick={handleSubmit} loading={submitting} disabled={submitting}>
            Subscribe — {formatPrice(weeklyPrice)}/week
          </Button>
          <p className="text-[10px] text-muted text-center mt-2">Subscription activates after payment verification. Renewed weekly.</p>
        </Card>
      </div>
    </div>
  );
}
