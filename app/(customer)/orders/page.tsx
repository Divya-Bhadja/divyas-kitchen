'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/lib/utils';

interface OrderItem { id: string; itemNameSnapshot: string; unitPriceInPaise: number; quantity: number; }
interface Order { id: string; servingDate: string; totalAmountInPaise: number; paymentStatus: string; orderStatus: string; items: OrderItem[]; createdAt: string; }

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/orders').then(r => r.json()).then(res => {
      if (res.success) setOrders(res.data);
      setLoading(false);
    });
  }, []);

  const statusVariant = (s: string) => {
    if (s === 'CONFIRMED' || s === 'VERIFIED') return 'success';
    if (s === 'PENDING' || s === 'PENDING_PAYMENT') return 'warning';
    if (s === 'REJECTED' || s === 'CANCELLED') return 'danger';
    return 'default';
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  if (loading) return <div className="py-20 text-center text-muted">Loading orders...</div>;

  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">My Orders</h1>
        {orders.length === 0 ? (
          <Card><p className="text-sm text-muted text-center py-6">No orders yet. Place your first order from the menu!</p></Card>
        ) : (
          <div className="space-y-4">
            {orders.map(order => (
              <Card key={order.id}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="text-sm font-medium text-primary">Order #{order.id.slice(-6)}</p>
                    <p className="text-xs text-muted">Serving: {formatDate(order.servingDate)}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant={statusVariant(order.paymentStatus)}>{order.paymentStatus.replace('_', ' ')}</Badge>
                    <Badge variant={statusVariant(order.orderStatus)}>{order.orderStatus.replace('_', ' ')}</Badge>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {order.items.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.itemNameSnapshot} × {item.quantity}</span>
                      <span className="text-muted">{formatPrice(item.unitPriceInPaise * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between font-medium text-sm mt-3 pt-2 border-t border-border">
                  <span>Total</span>
                  <span>{formatPrice(order.totalAmountInPaise)}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
