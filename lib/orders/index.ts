import { prisma } from '@/lib/db/prisma';
import { isEligibleServingDate, isServingDay } from '@/lib/dates';
import { calculateDailyCommittedCapacity, getMaxCapacity, getCapacityOverride } from '@/lib/capacity';
import type { CreateOrderInput } from '@/lib/validation';

export async function createOrder(userId: string, input: CreateOrderInput) {
  const { servingDate, items } = input;

  if (!isServingDay(servingDate)) {
    throw new Error('Sunday is not a serving day.');
  }
  if (!isEligibleServingDate(servingDate)) {
    throw new Error('Selected serving date is not within the eligible ordering window (2-5 days ahead, Monday-Saturday).');
  }

  const menuItemIds = items.map(i => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds }, isAvailable: true, isArchived: false },
  });
  if (menuItems.length !== new Set(menuItemIds).size) {
    throw new Error('One or more selected items are unavailable.');
  }

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const committed = await calculateDailyCommittedCapacity(servingDate);
  const maxCap = await getMaxCapacity(servingDate);
  const overrideBowls = await getCapacityOverride(servingDate);
  const remaining = maxCap + overrideBowls - committed;

  if (totalQuantity > remaining) {
    throw new Error(
      remaining <= 0
        ? 'Orders for this serving day are now closed.'
        : `Only ${remaining} fresh bowls remaining for this day.`
    );
  }

  const menuItemMap = new Map(menuItems.map(m => [m.id, m]));
  let totalAmountInPaise = 0;
  const orderItems = items.map(item => {
    const menuItem = menuItemMap.get(item.menuItemId)!;
    totalAmountInPaise += menuItem.priceInPaise * item.quantity;
    return {
      menuItemId: menuItem.id,
      itemNameSnapshot: menuItem.name,
      unitPriceInPaise: menuItem.priceInPaise,
      quantity: item.quantity,
      servingSizeSnapshot: menuItem.servingSizeMl,
    };
  });

  const order = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        userId,
        servingDate: new Date(servingDate),
        totalAmountInPaise,
        paymentStatus: 'PENDING',
        orderStatus: 'PENDING_PAYMENT',
        items: { create: orderItems },
      },
      include: { items: { include: { menuItem: true } }, user: true },
    });

    await tx.payment.create({
      data: {
        userId,
        orderId: newOrder.id,
        amountInPaise: totalAmountInPaise,
        paymentMethod: 'UPI',
        status: 'PENDING',
      },
    });

    return newOrder;
  });

  return order;
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: { include: { menuItem: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getOrderDetails(orderId: string, userId?: string) {
  const where: Record<string, unknown> = { id: orderId };
  if (userId) where.userId = userId;
  return prisma.order.findFirst({
    where,
    include: {
      items: { include: { menuItem: true } },
      user: {
        select: {
          id: true, name: true, email: true, phone: true, age: true,
          hasAllergies: true, allergies: true, customAllergies: true,
          fitnessGoal: true, hasTrainer: true, trainerName: true, dietPlanDetails: true,
        },
      },
      payments: true,
    },
  });
}

export async function getAdminOrders(filters?: {
  status?: string;
  paymentStatus?: string;
  servingDate?: string;
  search?: string;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (filters?.status) where.orderStatus = filters.status;
  if (filters?.paymentStatus) where.paymentStatus = filters.paymentStatus;
  if (filters?.servingDate) where.servingDate = new Date(filters.servingDate);
  if (filters?.search) {
    where.user = {
      OR: [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search } },
      ],
    };
  }
  return prisma.order.findMany({
    where,
    include: {
      items: { include: { menuItem: true } },
      user: {
        select: { id: true, name: true, email: true, phone: true, hasAllergies: true, allergies: true, customAllergies: true },
      },
      payments: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getPendingOrders() {
  return prisma.order.findMany({
    where: { orderStatus: 'PENDING_PAYMENT' },
    include: {
      items: { include: { menuItem: true } },
      user: {
        select: { id: true, name: true, email: true, phone: true, hasAllergies: true, allergies: true, customAllergies: true },
      },
      payments: true,
    },
    orderBy: { createdAt: 'asc' },
  });
}
