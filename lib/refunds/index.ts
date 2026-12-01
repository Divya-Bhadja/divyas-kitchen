import { prisma } from '@/lib/db/prisma';

export async function getRefunds(status?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (status) where.status = status;
  return prisma.refund.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      subscriptionCycle: { include: { meals: true, subscription: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function completeRefund(refundId: string, adminEmail: string, transactionReference?: string) {
  return prisma.$transaction(async (tx) => {
    const refund = await tx.refund.findUnique({ where: { id: refundId } });
    if (!refund) throw new Error('Refund not found.');
    if (refund.status === 'COMPLETED') throw new Error('Refund already completed.');

    await tx.refund.update({
      where: { id: refundId },
      data: { status: 'COMPLETED', transactionReference, verifiedBy: adminEmail, completedAt: new Date() },
    });
    await tx.adminAuditLog.create({
      data: { adminEmail, action: 'COMPLETE_REFUND', entityType: 'Refund', entityId: refundId, details: JSON.stringify({ amount: refund.refundAmountInPaise, transactionReference }) },
    });
  });
}
