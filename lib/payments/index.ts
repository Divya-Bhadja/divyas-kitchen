import { prisma } from '@/lib/db/prisma';
import { calculateDailyCommittedCapacity, getMaxCapacity, getCapacityOverride } from '@/lib/capacity';

export async function verifyOrderPayment(orderId: string, adminEmail: string, transactionReference?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new Error('Order not found.');
    if (order.paymentStatus === 'VERIFIED') throw new Error('Payment already verified.');

    const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const servingDate = order.servingDate.toISOString().split('T')[0];
    const committed = await calculateDailyCommittedCapacity(servingDate);
    const maxCap = await getMaxCapacity(servingDate);
    const overrideBowls = await getCapacityOverride(servingDate);
    const remaining = maxCap + overrideBowls - committed;

    if (totalQuantity > remaining) {
      throw new Error(`Insufficient capacity. Available: ${remaining}, Required: ${totalQuantity}. Consider a capacity override.`);
    }

    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'VERIFIED', orderStatus: 'CONFIRMED' } });
    await tx.payment.updateMany({
      where: { orderId, status: 'PENDING' },
      data: { status: 'VERIFIED', verifiedBy: adminEmail, verifiedAt: new Date(), transactionReference },
    });
    await tx.adminAuditLog.create({
      data: { adminEmail, action: 'VERIFY_ORDER_PAYMENT', entityType: 'Order', entityId: orderId, details: JSON.stringify({ totalQuantity, transactionReference }) },
    });
    return order;
  });
}

export async function rejectOrder(orderId: string, adminEmail: string, reason?: string) {
  return prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'REJECTED', orderStatus: 'REJECTED', adminNotes: reason } });
    await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'REJECTED', verifiedBy: adminEmail, verifiedAt: new Date() } });
    await tx.adminAuditLog.create({
      data: { adminEmail, action: 'REJECT_ORDER', entityType: 'Order', entityId: orderId, details: JSON.stringify({ reason }) },
    });
  });
}

export async function verifySubscriptionPayment(cycleId: string, adminEmail: string, transactionReference?: string) {
  return prisma.$transaction(async (tx) => {
    const cycle = await tx.subscriptionCycle.findUnique({ where: { id: cycleId }, include: { meals: true, subscription: true } });
    if (!cycle) throw new Error('Subscription cycle not found.');
    if (cycle.paymentStatus === 'VERIFIED') throw new Error('Payment already verified.');

    for (const meal of cycle.meals) {
      const servingDate = meal.servingDate.toISOString().split('T')[0];
      const committed = await calculateDailyCommittedCapacity(servingDate);
      const maxCap = await getMaxCapacity(servingDate);
      const overrideBowls = await getCapacityOverride(servingDate);
      if (maxCap + overrideBowls - committed < 1) {
        throw new Error(`Insufficient capacity on ${servingDate}. Cannot activate subscription.`);
      }
    }

    await tx.subscriptionCycle.update({ where: { id: cycleId }, data: { paymentStatus: 'VERIFIED', cycleStatus: 'ACTIVE', confirmedAt: new Date() } });
    await tx.subscription.update({ where: { id: cycle.subscriptionId }, data: { status: 'ACTIVE' } });
    await tx.payment.updateMany({
      where: { subscriptionCycleId: cycleId, status: 'PENDING' },
      data: { status: 'VERIFIED', verifiedBy: adminEmail, verifiedAt: new Date(), transactionReference },
    });
    await tx.adminAuditLog.create({
      data: { adminEmail, action: 'VERIFY_SUBSCRIPTION_PAYMENT', entityType: 'SubscriptionCycle', entityId: cycleId, details: JSON.stringify({ transactionReference }) },
    });
    return cycle;
  });
}

export async function getPendingPayments() {
  return prisma.payment.findMany({
    where: { status: 'PENDING' },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      order: { include: { items: { include: { menuItem: true } } } },
      subscriptionCycle: { include: { meals: { include: { menuItem: true } }, subscription: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}
