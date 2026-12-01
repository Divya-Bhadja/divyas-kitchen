import { prisma } from '@/lib/db/prisma';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getKitchenPrepDates, getBusinessToday } from '@/lib/dates';
import { getRemainingCapacity } from '@/lib/capacity';
import { formatPrice } from '@/lib/utils';
import Link from 'next/link';

export default async function AdminOverview() {
  const today = getBusinessToday();
  const prepDates = getKitchenPrepDates();
  const nextDate = prepDates[0] || today;

  const [
    pendingOrders,
    activeSubscriptions,
    pendingPayments,
    todayCapacity,
    totalCustomers,
  ] = await Promise.all([
    prisma.order.count({ where: { orderStatus: 'PENDING_PAYMENT' } }),
    prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    prisma.payment.count({ where: { status: 'PENDING' } }),
    getRemainingCapacity(nextDate),
    prisma.user.count({ where: { profileComplete: true } }),
  ]);

  // Today's confirmed bowls
  const confirmedItems = await prisma.orderItem.aggregate({
    _sum: { quantity: true },
    where: {
      order: { servingDate: new Date(nextDate), paymentStatus: 'VERIFIED', orderStatus: { in: ['CONFIRMED', 'PREPARING', 'READY'] } },
    },
  });
  const subMeals = await prisma.subscriptionMeal.count({
    where: {
      servingDate: new Date(nextDate),
      mealStatus: { in: ['SCHEDULED', 'LOCKED'] },
      cycle: { paymentStatus: 'VERIFIED', cycleStatus: { in: ['ACTIVE', 'COMPLETED'] } },
    },
  });
  const confirmedBowls = (confirmedItems._sum.quantity || 0) + subMeals;

  // Revenue this month
  const monthStart = new Date(today.slice(0, 7) + '-01');
  const revenue = await prisma.payment.aggregate({
    _sum: { amountInPaise: true },
    where: { status: 'VERIFIED', createdAt: { gte: monthStart } },
  });

  const stats = [
    { label: `Confirmed Bowls (${nextDate})`, value: confirmedBowls, href: '/admin/kitchen' },
    { label: 'Available Capacity', value: todayCapacity.remainingBowls, href: '/admin/capacity' },
    { label: 'Pending Payments', value: pendingPayments, href: '/admin/payments', alert: pendingPayments > 0 },
    { label: 'Active Subscriptions', value: activeSubscriptions, href: '/admin/subscriptions' },
    { label: 'Pending Orders', value: pendingOrders, href: '/admin/orders', alert: pendingOrders > 0 },
    { label: 'Total Customers', value: totalCustomers, href: '/admin/customers' },
  ];

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Dashboard Overview</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {stats.map(stat => (
          <Link key={stat.label} href={stat.href}>
            <Card hover className="text-center">
              <p className="text-2xl font-bold text-primary">{stat.value}</p>
              <p className="text-xs text-muted mt-1">{stat.label}</p>
              {stat.alert && <Badge variant="warning" className="mt-2">Action Needed</Badge>}
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardTitle>Monthly Revenue</CardTitle>
        <p className="text-2xl font-bold text-accent mt-2">{formatPrice(revenue._sum.amountInPaise || 0)}</p>
        <p className="text-xs text-muted">This month&apos;s verified payments</p>
      </Card>
    </div>
  );
}
