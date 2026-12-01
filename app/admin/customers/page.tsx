import { prisma } from '@/lib/db/prisma';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export default async function CustomersPage() {
  const customers = await prisma.user.findMany({
    where: { profileComplete: true },
    include: {
      _count: { select: { orders: true, subscriptions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Customers</h1>
      <div className="space-y-3">
        {customers.map(customer => (
          <Card key={customer.id}>
            <div className="flex flex-col sm:flex-row justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{customer.name || 'Unnamed'}</CardTitle>
                <p className="text-xs text-muted">{customer.email} · {customer.phone}</p>
                <div className="flex gap-2 mt-1 text-xs text-muted">
                  <span>Age: {customer.age}</span>
                  <span>· {customer._count.orders} orders</span>
                  <span>· {customer._count.subscriptions} subscriptions</span>
                </div>
                {customer.hasAllergies && customer.allergies.length > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-warning">⚠️</span>
                    {customer.allergies.map(a => <Badge key={a} variant="warning">{a}</Badge>)}
                    {customer.customAllergies && <span className="text-xs text-warning">({customer.customAllergies})</span>}
                  </div>
                )}
                {customer.fitnessGoal && <p className="text-xs text-muted mt-0.5">Goal: {customer.fitnessGoal}</p>}
                {customer.hasTrainer && <p className="text-xs text-muted">Trainer: {customer.trainerName}</p>}
              </div>
            </div>
          </Card>
        ))}
        {customers.length === 0 && <Card><p className="text-sm text-muted text-center py-6">No customers yet.</p></Card>}
      </div>
    </div>
  );
}
