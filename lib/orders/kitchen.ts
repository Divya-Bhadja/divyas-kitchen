import { prisma } from '@/lib/db/prisma';
import { getKitchenPrepDates } from '@/lib/dates';
import type { KitchenPrepDay, KitchenPrepItem } from '@/types';

export async function getKitchenPreparation(specificDate?: string): Promise<KitchenPrepDay[]> {
  const dates = specificDate ? [specificDate] : getKitchenPrepDates();
  const prepDays: KitchenPrepDay[] = [];

  for (const dateStr of dates) {
    const dateObj = new Date(dateStr);
    const orders = await prisma.order.findMany({
      where: { servingDate: dateObj, orderStatus: { in: ['CONFIRMED', 'PREPARING', 'READY'] }, paymentStatus: 'VERIFIED' },
      include: {
        items: { include: { menuItem: true } },
        user: { select: { name: true, phone: true, hasAllergies: true, allergies: true, customAllergies: true } },
      },
    });

    const subMeals = await prisma.subscriptionMeal.findMany({
      where: {
        servingDate: dateObj,
        mealStatus: { in: ['SCHEDULED', 'LOCKED'] },
        cycle: { paymentStatus: 'VERIFIED', cycleStatus: { in: ['ACTIVE', 'COMPLETED'] } },
      },
      include: {
        menuItem: true,
        cycle: { include: { subscription: { include: { user: { select: { name: true, phone: true, hasAllergies: true, allergies: true, customAllergies: true } } } } } },
      },
    });

    const itemMap = new Map<string, KitchenPrepItem>();

    for (const order of orders) {
      for (const item of order.items) {
        const existing = itemMap.get(item.menuItemId) || { menuItemName: item.itemNameSnapshot, totalQuantity: 0, orders: [] };
        existing.totalQuantity += item.quantity;
        existing.orders.push({
          customerName: order.user.name || 'Unknown',
          customerPhone: order.user.phone || '',
          quantity: item.quantity,
          orderType: 'single' as const,
          allergies: order.user.hasAllergies ? order.user.allergies : [],
          customAllergies: order.user.customAllergies,
          orderId: order.id,
        });
        itemMap.set(item.menuItemId, existing);
      }
    }

    for (const meal of subMeals) {
      const existing = itemMap.get(meal.menuItemId) || { menuItemName: meal.itemNameSnapshot, totalQuantity: 0, orders: [] };
      existing.totalQuantity += 1;
      existing.orders.push({
        customerName: meal.cycle.subscription.user.name || 'Unknown',
        customerPhone: meal.cycle.subscription.user.phone || '',
        quantity: 1,
        orderType: 'subscription' as const,
        allergies: meal.cycle.subscription.user.hasAllergies ? meal.cycle.subscription.user.allergies : [],
        customAllergies: meal.cycle.subscription.user.customAllergies,
        orderId: meal.cycle.subscriptionId,
      });
      itemMap.set(meal.menuItemId, existing);
    }

    const totalBowls = Array.from(itemMap.values()).reduce((sum, item) => sum + item.totalQuantity, 0);
    prepDays.push({
      date: dateStr,
      totalBowls,
      items: Array.from(itemMap.values()).sort((a, b) => b.totalQuantity - a.totalQuantity),
    });
  }

  return prepDays;
}
