'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatPrice } from '@/lib/utils';

interface SubMeal { id: string; servingDate: string; itemNameSnapshot: string; mealStatus: string; menuItemId: string; }
interface SubCycle { id: string; startDate: string; endDate: string; weeklyPriceInPaise: number; paymentStatus: string; cycleStatus: string; meals: SubMeal[]; }
interface Subscription { id: string; status: string; cycles: SubCycle[]; }

export default function ManageSubscriptionPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/subscriptions').then(r => r.json()).then(res => {
      if (res.success) setSubscriptions(res.data);
      setLoading(false);
    });
  }, []);

  const handleCancel = async (subId: string) => {
    if (!confirm('Cancel this subscription? A refund for unused meals will be calculated.')) return;
    setCancelling(subId);
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', subscriptionId: subId }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Subscription cancelled. Refund: ${formatPrice(data.data.refundAmount)} (${data.data.unusedMeals} unused meals)`);
        // Reload
        const refreshed = await fetch('/api/subscriptions').then(r => r.json());
        if (refreshed.success) setSubscriptions(refreshed.data);
      } else {
        setMessage(data.error || 'Failed to cancel');
      }
    } catch { setMessage('Failed to cancel subscription'); }
    finally { setCancelling(''); }
  };

  const dayName = (d: string) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  const statusVariant = (s: string) => {
    if (s === 'ACTIVE' || s === 'VERIFIED' || s === 'SERVED') return 'success';
    if (s === 'PENDING_PAYMENT' || s === 'PENDING' || s === 'SCHEDULED' || s === 'UPCOMING') return 'warning';
    if (s === 'CANCELLED' || s === 'EXPIRED') return 'danger';
    return 'default';
  };

  if (loading) return <div className="py-20 text-center text-muted">Loading subscriptions...</div>;

  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">My Subscriptions</h1>

        {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

        {subscriptions.length === 0 ? (
          <Card><p className="text-sm text-muted text-center py-6">No subscriptions yet.</p></Card>
        ) : (
          <div className="space-y-5">
            {subscriptions.map(sub => (
              <Card key={sub.id}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm font-medium text-primary">Subscription #{sub.id.slice(-6)}</p>
                    <Badge variant={statusVariant(sub.status)} className="mt-1">{sub.status.replace('_', ' ')}</Badge>
                  </div>
                  {sub.status === 'ACTIVE' && (
                    <Button variant="danger" size="sm" onClick={() => handleCancel(sub.id)} loading={cancelling === sub.id}>
                      Cancel
                    </Button>
                  )}
                </div>

                {sub.cycles.map(cycle => (
                  <div key={cycle.id} className="mb-3 last:mb-0">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs text-muted">Week of {dayName(cycle.startDate)}</p>
                      <div className="flex gap-1">
                        <Badge variant={statusVariant(cycle.paymentStatus)}>{cycle.paymentStatus}</Badge>
                        <Badge variant={statusVariant(cycle.cycleStatus)}>{cycle.cycleStatus}</Badge>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {cycle.meals.map(meal => (
                        <div key={meal.id} className="flex justify-between text-sm py-1 border-b border-border/50 last:border-0">
                          <span className="text-muted">{dayName(meal.servingDate)}</span>
                          <div className="flex items-center gap-2">
                            <span>{meal.itemNameSnapshot}</span>
                            <Badge variant={statusVariant(meal.mealStatus)} className="text-[10px]">{meal.mealStatus}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-right mt-2">
                      <span className="text-sm font-medium">{formatPrice(cycle.weeklyPriceInPaise)}</span>
                    </div>
                  </div>
                ))}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
