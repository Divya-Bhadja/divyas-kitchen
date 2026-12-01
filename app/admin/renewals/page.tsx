'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatPrice } from '@/lib/utils';
import { confirmSubscriptionPayment } from '@/app/admin/actions';

interface Renewal {
  id: string;
  user: { name: string | null; email: string | null; phone: string | null; };
  cycles: Array<{
    id: string; startDate: string; weeklyPriceInPaise: number; paymentStatus: string;
    meals: Array<{ servingDate: string; itemNameSnapshot: string; }>;
  }>;
}

export default function RenewalsPage() {
  const [renewals, setRenewals] = useState<Renewal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const fetchData = () => {
    fetch('/api/admin/renewals').then(r => r.json()).then(res => {
      if (res.success) setRenewals(res.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, []);

  const handleConfirm = (cycleId: string) => {
    const ref = prompt('Transaction reference (optional):');
    startTransition(async () => {
      const result = await confirmSubscriptionPayment(cycleId, ref || undefined);
      setMessage(result.success ? 'Renewal confirmed!' : result.error || 'Failed');
      fetchData();
    });
  };

  if (loading) return <div className="py-10 text-center text-muted">Loading renewals...</div>;

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Subscription Renewals — Upcoming Monday</h1>

      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      {renewals.length === 0 ? (
        <Card><p className="text-sm text-muted text-center py-6">No renewal actions needed.</p></Card>
      ) : (
        <div className="space-y-4">
          {renewals.map(sub => {
            const cycle = sub.cycles[0];
            return (
              <Card key={sub.id}>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-sm">{sub.user.name}</CardTitle>
                    <p className="text-xs text-muted">{sub.user.phone} · {sub.user.email}</p>
                  </div>
                  {cycle ? (
                    <Badge variant={cycle.paymentStatus === 'VERIFIED' ? 'success' : 'warning'}>
                      {cycle.paymentStatus === 'VERIFIED' ? 'Payment Verified' : 'Renewal Due'}
                    </Badge>
                  ) : (
                    <Badge variant="warning">No cycle created</Badge>
                  )}
                </div>
                {cycle && (
                  <div className="mt-3">
                    <p className="text-xs text-muted mb-2">Week of {new Date(cycle.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {cycle.meals.map((m, i) => (
                        <span key={i} className="text-[10px] bg-cream px-2 py-0.5 rounded border border-border">
                          {new Date(m.servingDate).toLocaleDateString('en-IN', { weekday: 'short' })}: {m.itemNameSnapshot.split(' ')[0]}
                        </span>
                      ))}
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm font-medium">{formatPrice(cycle.weeklyPriceInPaise)}</span>
                      {cycle.paymentStatus !== 'VERIFIED' && (
                        <Button size="sm" onClick={() => handleConfirm(cycle.id)} disabled={isPending}>Confirm Payment</Button>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
