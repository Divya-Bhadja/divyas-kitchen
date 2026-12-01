'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatPrice } from '@/lib/utils';
import { confirmOrderPayment, rejectOrderAction, confirmSubscriptionPayment, completeRefundAction } from '@/app/admin/actions';

interface PaymentData {
  id: string; amountInPaise: number; status: string; paymentMethod: string; createdAt: string;
  user: { name: string | null; email: string | null; phone: string | null };
  order?: { id: string; servingDate: string; items: { itemNameSnapshot: string; quantity: number }[] } | null;
  subscriptionCycle?: { id: string; startDate: string; } | null;
}

interface RefundData {
  id: string; unusedMeals: number; refundAmountInPaise: number; status: string;
  user: { name: string | null; };
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentData[]>([]);
  const [refunds, setRefunds] = useState<RefundData[]>([]);
  const [tab, setTab] = useState<'pending' | 'history' | 'refunds'>('pending');
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const fetchData = () => {
    Promise.all([
      fetch('/api/admin/payments').then(r => r.json()),
      fetch('/api/admin/refunds').then(r => r.json()),
    ]).then(([payRes, refRes]) => {
      if (payRes.success) setPayments(payRes.data);
      if (refRes.success) setRefunds(refRes.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, []);

  const handleConfirmOrder = (orderId: string) => {
    const ref = prompt('Transaction reference (optional):');
    startTransition(async () => {
      const result = await confirmOrderPayment(orderId, ref || undefined);
      setMessage(result.success ? 'Confirmed!' : result.error || 'Failed');
      fetchData();
    });
  };

  const handleRejectOrder = (orderId: string) => {
    startTransition(async () => {
      const result = await rejectOrderAction(orderId, 'Payment not received');
      setMessage(result.success ? 'Rejected.' : result.error || 'Failed');
      fetchData();
    });
  };

  const handleConfirmSub = (cycleId: string) => {
    const ref = prompt('Transaction reference (optional):');
    startTransition(async () => {
      const result = await confirmSubscriptionPayment(cycleId, ref || undefined);
      setMessage(result.success ? 'Subscription confirmed!' : result.error || 'Failed');
      fetchData();
    });
  };

  const handleCompleteRefund = (refundId: string) => {
    const ref = prompt('Refund transaction reference:');
    startTransition(async () => {
      const result = await completeRefundAction(refundId, ref || undefined);
      setMessage(result.success ? 'Refund completed!' : result.error || 'Failed');
      fetchData();
    });
  };

  if (loading) return <div className="py-10 text-center text-muted">Loading...</div>;

  const pending = payments.filter(p => p.status === 'PENDING');
  const verified = payments.filter(p => p.status !== 'PENDING');

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-4">Payments & Refunds</h1>
      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      <div className="flex gap-2 mb-6">
        {(['pending', 'history', 'refunds'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm rounded-md border transition-colors ${tab === t ? 'bg-accent text-white border-accent' : 'border-border text-body hover:bg-surface'}`}>
            {t === 'pending' ? `Pending (${pending.length})` : t === 'refunds' ? `Refunds (${refunds.length})` : 'History'}
          </button>
        ))}
      </div>

      {tab === 'pending' && (
        <div className="space-y-3">
          {pending.map(p => (
            <Card key={p.id} className="border-warning/30">
              <div className="flex flex-col sm:flex-row justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{p.user.name} · {p.user.phone}</p>
                  <p className="text-xs text-muted">{p.paymentMethod} · {formatPrice(p.amountInPaise)}</p>
                  {p.order && <p className="text-xs text-muted">Order for {new Date(p.order.servingDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}: {p.order.items.map(i => `${i.itemNameSnapshot} ×${i.quantity}`).join(', ')}</p>}
                  {p.subscriptionCycle && <p className="text-xs text-muted">Subscription cycle starting {new Date(p.subscriptionCycle.startDate).toLocaleDateString('en-IN')}</p>}
                </div>
                <div className="flex gap-2 items-start">
                  {p.order && (
                    <>
                      <Button size="sm" onClick={() => handleConfirmOrder(p.order!.id)} disabled={isPending}>Confirm</Button>
                      <Button size="sm" variant="danger" onClick={() => handleRejectOrder(p.order!.id)} disabled={isPending}>Reject</Button>
                    </>
                  )}
                  {p.subscriptionCycle && (
                    <Button size="sm" onClick={() => handleConfirmSub(p.subscriptionCycle!.id)} disabled={isPending}>Confirm</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
          {pending.length === 0 && <Card><p className="text-sm text-muted text-center py-4">No pending payments.</p></Card>}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-2">
          {verified.map(p => (
            <Card key={p.id}>
              <div className="flex justify-between">
                <div>
                  <p className="text-sm">{p.user.name} · {formatPrice(p.amountInPaise)}</p>
                  <p className="text-xs text-muted">{new Date(p.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
                <Badge variant={p.status === 'VERIFIED' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'default'}>{p.status}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'refunds' && (
        <div className="space-y-3">
          {refunds.map(r => (
            <Card key={r.id}>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium">{r.user.name}</p>
                  <p className="text-xs text-muted">{r.unusedMeals} unused meals · {formatPrice(r.refundAmountInPaise)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.status === 'COMPLETED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'default'}>{r.status}</Badge>
                  {r.status === 'PENDING' && (
                    <Button size="sm" onClick={() => handleCompleteRefund(r.id)} disabled={isPending}>Complete</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
          {refunds.length === 0 && <Card><p className="text-sm text-muted text-center py-4">No refunds.</p></Card>}
        </div>
      )}
    </div>
  );
}
