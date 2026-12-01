import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockPrisma = vi.hoisted(() => {
  const prismaObj = {
    menuItem: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    orderItem: {
      aggregate: vi.fn(),
    },
    subscriptionMeal: {
      count: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    dailyCapacity: {
      findUnique: vi.fn(),
    },
    capacityOverride: {
      aggregate: vi.fn(),
    },
    appSetting: {
      findUnique: vi.fn(),
    },
    order: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    payment: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    subscription: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    subscriptionCycle: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    refund: {
      create: vi.fn(),
    },
    adminAuditLog: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  prismaObj.$transaction.mockImplementation(async (cb: (tx: typeof prismaObj) => Promise<unknown>) => cb(prismaObj));
  return prismaObj;
});

vi.mock('@/lib/db/prisma', () => ({
  prisma: mockPrisma,
}));

vi.mock('@/lib/auth/config', () => ({
  auth: vi.fn(),
}));

import { createOrder } from '@/lib/orders';
import { getRemainingCapacity, validateOrderQuantity } from '@/lib/capacity';
import { getDefaultMealAllocation, cancelSubscription } from '@/lib/subscriptions';
import { verifyOrderPayment, verifySubscriptionPayment } from '@/lib/payments';
import { isAdminEmail } from '@/lib/auth/helpers';

describe('Divya\'s Kitchen Core Business Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T10:00:00+05:30')); // Monday
    mockPrisma.appSetting.findUnique.mockResolvedValue({ key: 'default_daily_capacity', value: '22' });
    mockPrisma.dailyCapacity.findUnique.mockResolvedValue(null);
    mockPrisma.capacityOverride.aggregate.mockResolvedValue({ _sum: { additionalBowls: 0 } });
    mockPrisma.orderItem.aggregate.mockResolvedValue({ _sum: { quantity: 0 } });
    mockPrisma.subscriptionMeal.count.mockResolvedValue(0);
  });

  describe('Capacity Calculations', () => {
    it('calculates remaining capacity from confirmed orders and active subscription meals only', async () => {
      mockPrisma.orderItem.aggregate
        .mockResolvedValueOnce({ _sum: { quantity: 10 } }) // committed orders
        .mockResolvedValueOnce({ _sum: { quantity: 5 } }); // pending orders (should not reduce remaining)
      mockPrisma.subscriptionMeal.count
        .mockResolvedValueOnce(4) // active sub meals
        .mockResolvedValueOnce(2); // pending sub meals

      const cap = await getRemainingCapacity('2026-12-02');
      expect(cap.maxBowls).toBe(22);
      expect(cap.committedBowls).toBe(14);
      expect(cap.pendingBowls).toBe(7);
      expect(cap.remainingBowls).toBe(8);
      expect(cap.isAvailable).toBe(true);
    });

    it('includes admin capacity override in effective max bowls', async () => {
      mockPrisma.capacityOverride.aggregate.mockResolvedValue({ _sum: { additionalBowls: 2 } });
      mockPrisma.orderItem.aggregate.mockResolvedValue({ _sum: { quantity: 22 } });
      const cap = await getRemainingCapacity('2026-12-02');
      expect(cap.maxBowls).toBe(24);
      expect(cap.remainingBowls).toBe(2);
      expect(cap.overrideActive).toBe(true);
    });

    it('rejects quantity exceeding remaining capacity with customer-friendly message', async () => {
      mockPrisma.orderItem.aggregate.mockResolvedValue({ _sum: { quantity: 19 } });
      const res = await validateOrderQuantity('2026-12-02', 4);
      expect(res.valid).toBe(false);
      expect(res.remaining).toBe(3);
      expect(res.message).toContain('Only 3 fresh bowls remaining');
    });
  });

  describe('Single Order Validation', () => {
    it('rejects orders on Sunday or outside 2-5 day window', async () => {
      await expect(
        createOrder('user1', { servingDate: '2026-12-06', items: [{ menuItemId: 'm1', quantity: 1 }] })
      ).rejects.toThrow('Sunday is not a serving day');

      await expect(
        createOrder('user1', { servingDate: '2026-12-01', items: [{ menuItemId: 'm1', quantity: 1 }] })
      ).rejects.toThrow('not within the eligible ordering window');
    });

    it('rejects paused or invalid menu items', async () => {
      mockPrisma.menuItem.findMany.mockResolvedValue([]);
      await expect(
        createOrder('user1', { servingDate: '2026-12-02', items: [{ menuItemId: 'paused', quantity: 1 }] })
      ).rejects.toThrow('unavailable');
    });

    it('creates order with server-calculated total and pending payment status', async () => {
      mockPrisma.menuItem.findMany.mockResolvedValue([
        { id: 'm1', name: 'Channa and Paneer Salad', priceInPaise: 15000, servingSizeMl: 250 },
        { id: 'm2', name: 'Greek Quinoa Salad', priceInPaise: 15000, servingSizeMl: 250 },
      ]);
      mockPrisma.order.create.mockResolvedValue({ id: 'ord1', totalAmountInPaise: 45000, items: [] });

      await createOrder('user1', {
        servingDate: '2026-12-02',
        items: [
          { menuItemId: 'm1', quantity: 2 },
          { menuItemId: 'm2', quantity: 1 },
        ],
      });

      expect(mockPrisma.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            totalAmountInPaise: 45000,
            paymentStatus: 'PENDING',
            orderStatus: 'PENDING_PAYMENT',
          }),
        })
      );
    });
  });

  describe('Subscriptions & Refunds', () => {
    it('allocates 6 default meals with Saturday repeating Monday', async () => {
      const items = [
        { id: 'm1', name: 'Channa and Paneer Salad' },
        { id: 'm2', name: 'Warm Zucchini Salad' },
        { id: 'm3', name: 'Caprese Salad with Avocado' },
        { id: 'm4', name: 'Mexican Black Bean Salad' },
        { id: 'm5', name: 'Greek Quinoa Salad' },
      ];
      mockPrisma.menuItem.findMany.mockResolvedValue(items);

      const allocation = await getDefaultMealAllocation('2026-12-07');
      expect(allocation).toHaveLength(6);
      expect(allocation[0].menuItemId).toBe('m1'); // Monday
      expect(allocation[5].menuItemId).toBe('m1'); // Saturday repeats Monday
    });

    it('calculates unused meal refunds in integer paise on cancellation', async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue({
        id: 'sub1',
        userId: 'user1',
        status: 'ACTIVE',
        cycles: [
          {
            id: 'cyc1',
            weeklyPriceInPaise: 60000,
            meals: [
              { mealStatus: 'SERVED' },
              { mealStatus: 'LOCKED' },
              { mealStatus: 'SCHEDULED' },
              { mealStatus: 'SCHEDULED' },
              { mealStatus: 'SCHEDULED' },
              { mealStatus: 'SCHEDULED' },
            ],
          },
        ],
      });

      const result = await cancelSubscription('sub1', 'user1');
      expect(result.unusedMeals).toBe(4);
      expect(result.refundAmount).toBe(40000); // 4 * ₹100
      expect(mockPrisma.refund.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            unusedMeals: 4,
            refundAmountInPaise: 40000,
            status: 'PENDING',
          }),
        })
      );
    });
  });

  describe('Payment Verification & Capacity Enforcement', () => {
    it('prevents confirming order when capacity is insufficient', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({
        id: 'ord1',
        servingDate: new Date('2026-12-02'),
        paymentStatus: 'PENDING',
        items: [{ quantity: 3 }],
      });
      mockPrisma.orderItem.aggregate.mockResolvedValue({ _sum: { quantity: 20 } });

      await expect(verifyOrderPayment('ord1', 'bhadjadivya5@gmail.com')).rejects.toThrow('Insufficient capacity');
    });

    it('prevents duplicate order payment confirmation', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({
        id: 'ord1',
        servingDate: new Date('2026-12-02'),
        paymentStatus: 'VERIFIED',
        items: [{ quantity: 1 }],
      });

      await expect(verifyOrderPayment('ord1', 'bhadjadivya5@gmail.com')).rejects.toThrow('Payment already verified');
    });

    it('prevents activating subscription if any day lacks capacity', async () => {
      mockPrisma.subscriptionCycle.findUnique.mockResolvedValue({
        id: 'cyc1',
        subscriptionId: 'sub1',
        paymentStatus: 'PENDING',
        meals: [
          { servingDate: new Date('2026-12-07') },
          { servingDate: new Date('2026-12-08') },
        ],
      });
      mockPrisma.orderItem.aggregate.mockResolvedValue({ _sum: { quantity: 22 } });

      await expect(verifySubscriptionPayment('cyc1', 'bhadjadivya5@gmail.com')).rejects.toThrow('Insufficient capacity');
    });
  });

  describe('Admin Authorization', () => {
    it('allows configured admin emails and rejects non-admin emails', () => {
      process.env.ADMIN_EMAILS = 'bhadjadivya5@gmail.com';
      expect(isAdminEmail('bhadjadivya5@gmail.com')).toBe(true);
      expect(isAdminEmail('customer@example.com')).toBe(false);
      expect(isAdminEmail(null)).toBe(false);
    });
  });
});
