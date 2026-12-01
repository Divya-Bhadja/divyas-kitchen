'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatPrice } from '@/lib/utils';
import { confirmOrderPayment, rejectOrderAction } from '@/app/admin/actions';

interface OrderItem { id: string; itemNameSnapshot: string; unitPriceInPaise: number; quantity: number; }
interface OrderUser { name: string | null; email: string | null; phone: string | null; allergies: string[]; customAllergies: string | null; }
interface Order {
  id: string; servingDate: string; totalAmountInPaise: number; paymentStatus: string;
  orderStatus: string; createdAt: string; items: OrderItem[]; user: OrderUser;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const fetchOrders = () => {
    fetch(`/api/admin/orders?search=${search}`).then(r => r.json()).then(res => {
      if (res.success) setOrders(res.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchOrders(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConfirm = (orderId: string) => {
    const ref = prompt('Transaction reference (optional):');
    startTransition(async () => {
      const result = await confirmOrderPayment(orderId, ref || undefined);
      setMessage(result.success ? 'Payment confirmed!' : result.error || 'Failed');
      fetchOrders();
    });
  };

  const handleReject = (orderId: string) => {
    const reason = prompt('Rejection reason:');
    if (reason === null) return;
    startTransition(async () => {
      const result = await rejectOrderAction(orderId, reason);
      setMessage(result.success ? 'Order rejected.' : result.error || 'Failed');
      fetchOrders();
    });
  };

  const statusVariant = (s: string) => {
    if (s === 'CONFIRMED' || s === 'VERIFIED') return 'success' as const;
    if (s.includes('PENDING')) return 'warning' as const;
    if (s === 'REJECTED' || s === 'CANCELLED') return 'danger' as const;
    return 'default' as const;
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  if (loading) return <div className="py-10 text-center text-muted">Loading orders...</div>;

  const pending = orders.filter(o => o.orderStatus === 'PENDING_PAYMENT');
  const other = orders.filter(o => o.orderStatus !== 'PENDING_PAYMENT');

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-4">Order Management</h1>

      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      <div className="mb-4 flex gap-2">
        <Input placeholder="Search by name, email, phone..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
        <Button variant="secondary" onClick={fetchOrders}>Search</Button>
      </div>

      {pending.length > 0 && (
        <>
          <h2 className="text-sm font-semibold text-warning mb-3">⏳ Pending Payment ({pending.length})</h2>
          <div className="space-y-3 mb-6">
            {pending.map(order => (
              <Card key={order.id} className="border-warning/30">
                <div className="flex flex-col md:flex-row justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">#{order.id.slice(-6)}</span>
                      <span className="text-xs text-muted">{order.user.name}</span>
                      <span className="text-xs text-muted">{order.user.phone}</span>
                    </div>
                    <p className="text-xs text-muted">Serving: {formatDate(order.servingDate)} · Ordered: {formatDate(order.createdAt)}</p>
                    <div className="mt-1 text-xs">{order.items.map(i => `${i.itemNameSnapshot} ×${i.quantity}`).join(', ')}</div>
                    <p className="text-sm font-medium mt-1">{formatPrice(order.totalAmountInPaise)}</p>
                    {order.user.allergies?.length > 0 && (
                      <p className="text-xs text-warning mt-1">⚠️ Allergies: {order.user.allergies.join(', ')} {order.user.customAllergies && `(${order.user.customAllergies})`}</p>
                    )}
                  </div>
                  <div className="flex gap-2 items-start">
                    <Button size="sm" onClick={() => handleConfirm(order.id)} disabled={isPending}>Confirm</Button>
                    <Button size="sm" variant="danger" onClick={() => handleReject(order.id)} disabled={isPending}>Reject</Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <h2 className="text-sm font-semibold text-primary mb-3">All Orders ({other.length})</h2>
      <div className="space-y-2">
        {other.map(order => (
          <Card key={order.id}>
            <div className="flex flex-col sm:flex-row justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">#{order.id.slice(-6)}</span>
                  <span className="text-xs">{order.user.name}</span>
                  <Badge variant={statusVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
                  <Badge variant={statusVariant(order.orderStatus)}>{order.orderStatus.replace('_', ' ')}</Badge>
                </div>
                <p className="text-xs text-muted mt-0.5">Serving: {formatDate(order.servingDate)} · {order.items.map(i => `${i.itemNameSnapshot} ×${i.quantity}`).join(', ')}</p>
              </div>
              <span className="text-sm font-medium">{formatPrice(order.totalAmountInPaise)}</span>
            </div>
          </Card>
        ))}
        {other.length === 0 && <p className="text-sm text-muted">No orders found.</p>}
      </div>
    </div>
  );
}
