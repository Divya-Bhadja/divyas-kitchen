import { prisma } from '@/lib/db/prisma';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/lib/utils';

export default async function SubscriptionsPage() {
  const subscriptions = await prisma.subscription.findMany({
    include: {
      user: { select: { name: true, email: true, phone: true, allergies: true } },
      cycles: {
        include: { meals: { include: { menuItem: true }, orderBy: { servingDate: 'asc' } } },
        orderBy: { startDate: 'desc' }, take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const statusVariant = (s: string) => {
    if (s === 'ACTIVE' || s === 'VERIFIED') return 'success' as const;
    if (s.includes('PENDING')) return 'warning' as const;
    if (s === 'CANCELLED' || s === 'EXPIRED') return 'danger' as const;
    return 'default' as const;
  };

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Subscriptions</h1>
      <div className="space-y-4">
        {subscriptions.map(sub => {
          const cycle = sub.cycles[0];
          return (
            <Card key={sub.id}>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <CardTitle className="text-sm">{sub.user.name || 'Customer'}</CardTitle>
                  <p className="text-xs text-muted">{sub.user.email} · {sub.user.phone}</p>
                </div>
                <Badge variant={statusVariant(sub.status)}>{sub.status.replace('_', ' ')}</Badge>
              </div>
              {cycle && (
                <div>
                  <div className="flex justify-between text-xs text-muted mb-2">
                    <span>Cycle: {new Date(cycle.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {new Date(cycle.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    <span>{formatPrice(cycle.weeklyPriceInPaise)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {cycle.meals.map(meal => (
                      <span key={meal.id} className="text-[10px] bg-cream px-2 py-0.5 rounded border border-border">
                        {new Date(meal.servingDate).toLocaleDateString('en-IN', { weekday: 'short' })}: {meal.itemNameSnapshot.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1 mt-2">
                    <Badge variant={statusVariant(cycle.paymentStatus)}>Payment: {cycle.paymentStatus}</Badge>
                    <Badge variant={statusVariant(cycle.cycleStatus)}>{cycle.cycleStatus}</Badge>
                  </div>
                </div>
              )}
              {sub.user.allergies.length > 0 && (
                <p className="text-xs text-warning mt-2">⚠️ Allergies: {sub.user.allergies.join(', ')}</p>
              )}
            </Card>
          );
        })}
        {subscriptions.length === 0 && <Card><p className="text-sm text-muted text-center py-6">No subscriptions yet.</p></Card>}
      </div>
    </div>
  );
}
