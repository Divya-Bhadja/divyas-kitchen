'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { updateCapacityAction, addCapacityOverrideAction } from '@/app/admin/actions';
import type { CapacityInfo } from '@/types';

export default function CapacityPage() {
  const [capacities, setCapacities] = useState<CapacityInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const fetchData = () => {
    fetch('/api/capacity').then(r => r.json()).then(res => {
      if (res.success) setCapacities(res.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, []);

  const handleOverride = (date: string) => {
    const bowls = prompt('Additional bowls (max 2):');
    if (!bowls) return;
    const reason = prompt('Reason for override:');
    if (!reason) return;
    startTransition(async () => {
      const result = await addCapacityOverrideAction(date, parseInt(bowls), reason);
      setMessage(result.success ? 'Override applied!' : 'Failed');
      fetchData();
    });
  };

  const handleSetCapacity = (date: string) => {
    const bowls = prompt('Set max bowls for this date:');
    if (!bowls) return;
    const reason = prompt('Reason (optional):');
    startTransition(async () => {
      const result = await updateCapacityAction(date, parseInt(bowls), reason || undefined);
      setMessage(result.success ? 'Capacity updated!' : 'Failed');
      fetchData();
    });
  };

  const formatDate = (d: string) => {
    const date = new Date(d + 'T00:00:00');
    return date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  };

  if (loading) return <div className="py-10 text-center text-muted">Loading capacity...</div>;

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Capacity Management</h1>
      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      <div className="space-y-4">
        {capacities.map(cap => {
          const pct = cap.maxBowls > 0 ? Math.round((cap.committedBowls / cap.maxBowls) * 100) : 0;
          return (
            <Card key={cap.date}>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <CardTitle className="text-sm">{formatDate(cap.date)}</CardTitle>
                  {cap.overrideActive && <span className="text-[10px] text-warning">Override active</span>}
                </div>
                <span className="text-sm font-bold text-primary">{cap.committedBowls} / {cap.maxBowls} Bowls</span>
              </div>

              {/* Progress bar */}
              <div className="h-3 bg-border rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-success'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-muted mb-3">
                <span>{cap.remainingBowls} remaining</span>
                <span>{cap.pendingBowls} pending</span>
              </div>

              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleSetCapacity(cap.date)} disabled={isPending}>
                  Set Capacity
                </Button>
                {cap.remainingBowls <= 2 && (
                  <Button size="sm" variant="ghost" onClick={() => handleOverride(cap.date)} disabled={isPending}>
                    Override (+2)
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
        {capacities.length === 0 && <p className="text-sm text-muted">No upcoming serving dates.</p>}
      </div>
    </div>
  );
}
