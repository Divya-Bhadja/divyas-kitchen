import { prisma } from '@/lib/db/prisma';
import { Card, CardTitle } from '@/components/ui/Card';
import { formatPrice } from '@/lib/utils';

export default async function ReportsPage() {
  // Total revenue
  const totalRevenue = await prisma.payment.aggregate({
    _sum: { amountInPaise: true },
    where: { status: 'VERIFIED' },
  });

  // Revenue by order type
  const orderRevenue = await prisma.payment.aggregate({
    _sum: { amountInPaise: true },
    where: { status: 'VERIFIED', orderId: { not: null } },
  });
  const subRevenue = await prisma.payment.aggregate({
    _sum: { amountInPaise: true },
    where: { status: 'VERIFIED', subscriptionCycleId: { not: null } },
  });

  // Total refunds
  const totalRefunds = await prisma.refund.aggregate({
    _sum: { refundAmountInPaise: true },
    where: { status: 'COMPLETED' },
  });

  // Total bowls sold
  const totalBowls = await prisma.orderItem.aggregate({
    _sum: { quantity: true },
    where: { order: { paymentStatus: 'VERIFIED' } },
  });
  const subMeals = await prisma.subscriptionMeal.count({
    where: { mealStatus: { in: ['SERVED', 'LOCKED', 'SCHEDULED'] }, cycle: { paymentStatus: 'VERIFIED' } },
  });

  // Popular items
  const popularItems = await prisma.orderItem.groupBy({
    by: ['menuItemId', 'itemNameSnapshot'],
    _sum: { quantity: true },
    where: { order: { paymentStatus: 'VERIFIED' } },
    orderBy: { _sum: { quantity: 'desc' } },
    take: 10,
  });

  // Customer count
  const totalCustomers = await prisma.user.count({ where: { profileComplete: true } });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Reports</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="text-center">
          <p className="text-xl font-bold text-primary">{formatPrice(totalRevenue._sum.amountInPaise || 0)}</p>
          <p className="text-xs text-muted mt-1">Total Revenue</p>
        </Card>
        <Card className="text-center">
          <p className="text-xl font-bold text-primary">{(totalBowls._sum.quantity || 0) + subMeals}</p>
          <p className="text-xs text-muted mt-1">Total Bowls</p>
        </Card>
        <Card className="text-center">
          <p className="text-xl font-bold text-primary">{totalCustomers}</p>
          <p className="text-xs text-muted mt-1">Customers</p>
        </Card>
        <Card className="text-center">
          <p className="text-xl font-bold text-danger">{formatPrice(totalRefunds._sum.refundAmountInPaise || 0)}</p>
          <p className="text-xs text-muted mt-1">Refunds</p>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardTitle>Revenue Breakdown</CardTitle>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Single Orders</span><span>{formatPrice(orderRevenue._sum.amountInPaise || 0)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Subscriptions</span><span>{formatPrice(subRevenue._sum.amountInPaise || 0)}</span></div>
            <div className="flex justify-between pt-2 border-t border-border font-medium">
              <span>Net Revenue</span>
              <span>{formatPrice((totalRevenue._sum.amountInPaise || 0) - (totalRefunds._sum.refundAmountInPaise || 0))}</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Popular Items</CardTitle>
          <div className="mt-3 space-y-2 text-sm">
            {popularItems.map((item, i) => (
              <div key={item.menuItemId} className="flex justify-between">
                <span className="text-muted">{i + 1}. {item.itemNameSnapshot}</span>
                <span className="font-medium">{item._sum.quantity} bowls</span>
              </div>
            ))}
            {popularItems.length === 0 && <p className="text-muted text-xs">No data yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
