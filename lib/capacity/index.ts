import { prisma } from '@/lib/db/prisma';
import type { CapacityInfo } from '@/types';

const DEFAULT_CAPACITY = 22;

export async function getDefaultCapacity(): Promise<number> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: 'default_daily_capacity' },
  });
  return setting ? parseInt(setting.value, 10) : DEFAULT_CAPACITY;
}

export async function getMaxCapacity(servingDate: string): Promise<number> {
  const dateOverride = await prisma.dailyCapacity.findUnique({
    where: { servingDate: new Date(servingDate) },
  });
  if (dateOverride) return dateOverride.maxBowls;
  return await getDefaultCapacity();
}

export async function calculateDailyCommittedCapacity(servingDate: string): Promise<number> {
  const dateObj = new Date(servingDate);
  const confirmedOrders = await prisma.orderItem.aggregate({
    _sum: { quantity: true },
    where: {
      order: {
        servingDate: dateObj,
        orderStatus: { in: ['CONFIRMED', 'PREPARING', 'READY', 'DELIVERED'] },
        paymentStatus: 'VERIFIED',
      },
    },
  });
  const activeMeals = await prisma.subscriptionMeal.count({
    where: {
      servingDate: dateObj,
      mealStatus: { in: ['SCHEDULED', 'LOCKED', 'SERVED'] },
      cycle: {
        paymentStatus: 'VERIFIED',
        cycleStatus: { in: ['ACTIVE', 'COMPLETED'] },
      },
    },
  });
  return (confirmedOrders._sum.quantity || 0) + activeMeals;
}

export async function calculatePendingBowls(servingDate: string): Promise<number> {
  const dateObj = new Date(servingDate);
  const pendingOrders = await prisma.orderItem.aggregate({
    _sum: { quantity: true },
    where: {
      order: {
        servingDate: dateObj,
        orderStatus: 'PENDING_PAYMENT',
      },
    },
  });
  const pendingMeals = await prisma.subscriptionMeal.count({
    where: {
      servingDate: dateObj,
      mealStatus: 'SCHEDULED',
      cycle: {
        paymentStatus: 'PENDING',
        cycleStatus: 'UPCOMING',
      },
    },
  });
  return (pendingOrders._sum.quantity || 0) + pendingMeals;
}

export async function getCapacityOverride(servingDate: string): Promise<number> {
  const overrides = await prisma.capacityOverride.aggregate({
    _sum: { additionalBowls: true },
    where: { servingDate: new Date(servingDate) },
  });
  return overrides._sum.additionalBowls || 0;
}

export async function getRemainingCapacity(servingDate: string): Promise<CapacityInfo> {
  const [maxBowls, committedBowls, pendingBowls, overrideBowls] = await Promise.all([
    getMaxCapacity(servingDate),
    calculateDailyCommittedCapacity(servingDate),
    calculatePendingBowls(servingDate),
    getCapacityOverride(servingDate),
  ]);
  const effectiveMax = maxBowls + overrideBowls;
  const remaining = effectiveMax - committedBowls;
  return {
    date: servingDate,
    maxBowls: effectiveMax,
    committedBowls,
    pendingBowls,
    remainingBowls: Math.max(0, remaining),
    isAvailable: remaining > 0,
    overrideActive: overrideBowls > 0,
  };
}

export async function validateOrderQuantity(
  servingDate: string,
  requestedQuantity: number
): Promise<{ valid: boolean; remaining: number; message?: string }> {
  const capacity = await getRemainingCapacity(servingDate);
  if (!capacity.isAvailable) {
    const dayName = new Date(servingDate).toLocaleDateString('en-IN', { weekday: 'long' });
    return { valid: false, remaining: 0, message: `All Fresh Bowls Claimed for ${dayName}.` };
  }
  if (requestedQuantity > capacity.remainingBowls) {
    return {
      valid: false,
      remaining: capacity.remainingBowls,
      message: `Only ${capacity.remainingBowls} fresh bowls remaining for this day.`,
    };
  }
  return { valid: true, remaining: capacity.remainingBowls - requestedQuantity };
}

export function getCapacityMessage(remaining: number, servingDate: string): string {
  if (remaining <= 0) {
    const dayName = new Date(servingDate).toLocaleDateString('en-IN', { weekday: 'long' });
    return `Kitchen at Capacity for ${dayName}.`;
  }
  if (remaining <= 5) return `Only ${remaining} Fresh Bowls Remaining.`;
  return `${remaining} bowls available.`;
}
