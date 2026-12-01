import { prisma } from '@/lib/db/prisma';
import { getNextMonday, getSubscriptionCycleDates, getSubscriptionEndDate, canModifyMeal } from '@/lib/dates';
import type { CreateSubscriptionInput, SwapMealInput } from '@/lib/validation';

export async function getDefaultMealAllocation(startMonday: string) {
  const menuItems = await prisma.menuItem.findMany({
    where: { isAvailable: true, isArchived: false },
    orderBy: { displayOrder: 'asc' },
    take: 5,
  });
  if (menuItems.length < 5) throw new Error('Not enough menu items available for subscription.');
  const cycleDates = getSubscriptionCycleDates(startMonday);
  return cycleDates.map((date, index) => ({
    servingDate: date,
    menuItemId: menuItems[index < 5 ? index : 0].id,
    menuItem: menuItems[index < 5 ? index : 0],
  }));
}

export async function getSubscriptionPrice(): Promise<number> {
  const setting = await prisma.appSetting.findUnique({ where: { key: 'weekly_subscription_price' } });
  return setting ? parseInt(setting.value, 10) : 60000;
}

export async function createSubscription(userId: string, input: CreateSubscriptionInput) {
  const startMonday = getNextMonday();
  const endDate = getSubscriptionEndDate(startMonday);
  const weeklyPrice = await getSubscriptionPrice();

  if (input.meals.length !== 6) throw new Error('Subscription must have exactly 6 meals.');

  const menuItemIds = input.meals.map(m => m.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds }, isAvailable: true, isArchived: false },
  });
  const menuItemMap = new Map(menuItems.map(m => [m.id, m]));

  for (const meal of input.meals) {
    if (!menuItemMap.has(meal.menuItemId)) throw new Error('One or more selected meals use unavailable menu items.');
  }

  const perMealPrice = Math.floor(weeklyPrice / 6);
  const remainder = weeklyPrice - perMealPrice * 6;

  return prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.create({ data: { userId, status: 'PENDING_PAYMENT' } });
    const cycle = await tx.subscriptionCycle.create({
      data: {
        subscriptionId: sub.id,
        startDate: new Date(startMonday),
        endDate: new Date(endDate),
        weeklyPriceInPaise: weeklyPrice,
        paymentStatus: 'PENDING',
        cycleStatus: 'UPCOMING',
        meals: {
          create: input.meals.map((meal, index) => {
            const menuItem = menuItemMap.get(meal.menuItemId)!;
            return {
              servingDate: new Date(meal.servingDate),
              menuItemId: meal.menuItemId,
              itemNameSnapshot: menuItem.name,
              unitPriceSnapshotInPaise: index === 0 ? perMealPrice + remainder : perMealPrice,
              servingSizeSnapshot: menuItem.servingSizeMl,
              mealStatus: canModifyMeal(meal.servingDate) ? 'SCHEDULED' : 'LOCKED',
            };
          }),
        },
      },
      include: { meals: { include: { menuItem: true } } },
    });

    await tx.payment.create({
      data: { userId, subscriptionCycleId: cycle.id, amountInPaise: weeklyPrice, paymentMethod: 'UPI', status: 'PENDING' },
    });

    return { subscription: sub, cycle };
  });
}

export async function swapMeal(userId: string, input: SwapMealInput) {
  const { cycleId, servingDate, newMenuItemId } = input;
  if (!canModifyMeal(servingDate)) throw new Error('This meal can no longer be modified. Changes must be made at least 2 days in advance.');

  const cycle = await prisma.subscriptionCycle.findFirst({ where: { id: cycleId, subscription: { userId } } });
  if (!cycle) throw new Error('Subscription cycle not found.');

  const newMenuItem = await prisma.menuItem.findFirst({ where: { id: newMenuItemId, isAvailable: true, isArchived: false } });
  if (!newMenuItem) throw new Error('Selected menu item is not available.');

  return prisma.subscriptionMeal.update({
    where: { cycleId_servingDate: { cycleId, servingDate: new Date(servingDate) } },
    data: {
      menuItemId: newMenuItemId,
      itemNameSnapshot: newMenuItem.name,
      unitPriceSnapshotInPaise: newMenuItem.priceInPaise,
      servingSizeSnapshot: newMenuItem.servingSizeMl,
    },
    include: { menuItem: true },
  });
}

export async function getUserSubscriptions(userId: string) {
  return prisma.subscription.findMany({
    where: { userId },
    include: {
      cycles: {
        include: { meals: { include: { menuItem: true }, orderBy: { servingDate: 'asc' } } },
        orderBy: { startDate: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getSubscriptionDetails(subscriptionId: string, userId?: string) {
  const where: Record<string, unknown> = { id: subscriptionId };
  if (userId) where.userId = userId;
  return prisma.subscription.findFirst({
    where,
    include: {
      user: {
        select: {
          id: true, name: true, email: true, phone: true, age: true,
          hasAllergies: true, allergies: true, customAllergies: true,
          fitnessGoal: true, hasTrainer: true, trainerName: true,
        },
      },
      cycles: {
        include: {
          meals: { include: { menuItem: true }, orderBy: { servingDate: 'asc' } },
          payments: true, refunds: true,
        },
        orderBy: { startDate: 'desc' },
      },
    },
  });
}

export async function getUpcomingRenewals() {
  const nextMonday = getNextMonday();
  return prisma.subscription.findMany({
    where: { status: 'ACTIVE' },
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true, hasAllergies: true, allergies: true, customAllergies: true },
      },
      cycles: {
        where: { startDate: new Date(nextMonday) },
        include: { meals: { include: { menuItem: true }, orderBy: { servingDate: 'asc' } }, payments: true },
      },
    },
  });
}

export async function cancelSubscription(subscriptionId: string, userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { id: subscriptionId, userId },
    include: {
      cycles: { where: { cycleStatus: 'ACTIVE' }, include: { meals: true }, orderBy: { startDate: 'desc' }, take: 1 },
    },
  });
  if (!subscription) throw new Error('Subscription not found.');
  if (subscription.status !== 'ACTIVE') throw new Error('Only active subscriptions can be cancelled.');

  const activeCycle = subscription.cycles[0];
  if (!activeCycle) {
    await prisma.subscription.update({ where: { id: subscriptionId }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
    return { refundAmount: 0, unusedMeals: 0 };
  }

  const servedOrLockedMeals = activeCycle.meals.filter(m => m.mealStatus === 'SERVED' || m.mealStatus === 'LOCKED').length;
  const unusedMeals = 6 - servedOrLockedMeals;
  const perMealValue = Math.floor(activeCycle.weeklyPriceInPaise / 6);
  const refundAmount = unusedMeals * perMealValue;

  await prisma.$transaction(async (tx) => {
    await tx.subscription.update({ where: { id: subscriptionId }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
    await tx.subscriptionCycle.update({ where: { id: activeCycle.id }, data: { cycleStatus: 'CANCELLED' } });
    await tx.subscriptionMeal.updateMany({ where: { cycleId: activeCycle.id, mealStatus: 'SCHEDULED' }, data: { mealStatus: 'CANCELLED' } });
    if (refundAmount > 0) {
      await tx.refund.create({
        data: { subscriptionCycleId: activeCycle.id, userId, unusedMeals, refundAmountInPaise: refundAmount, status: 'PENDING' },
      });
    }
  });

  return { refundAmount, unusedMeals };
}
