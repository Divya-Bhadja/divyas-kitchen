import { z } from 'zod';

// ─── Customer Profile ───────────────────────────────────────────

export const allergyOptions = ['Dairy', 'Nuts', 'Gluten', 'Soy', 'Chickpeas'] as const;

export const fitnessGoalOptions = [
  'Fat Loss',
  'Muscle Gain',
  'Weight Gain',
  'Lean Maintenance',
  'Do not want to disclose',
] as const;

export const customerProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15)
    .regex(/^[+]?[\d\s-]+$/, 'Invalid phone number format'),
  age: z.coerce
    .number()
    .int()
    .min(14, 'Must be at least 14 years old')
    .max(120, 'Invalid age'),
  hasAllergies: z.boolean(),
  allergies: z.array(z.string()).default([]),
  customAllergies: z.string().max(500).optional().nullable(),
  fitnessGoal: z.string().optional().nullable(),
  hasTrainer: z.boolean().default(false),
  trainerName: z.string().max(100).optional().nullable(),
  dietPlanDetails: z.string().max(1000).optional().nullable(),
});

export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;

// ─── Order Creation ─────────────────────────────────────────────

export const cartItemSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50),
});

export const createOrderSchema = z.object({
  servingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  items: z.array(cartItemSchema).min(1, 'Order must contain at least one item'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// ─── Subscription Creation ──────────────────────────────────────

export const subscriptionMealSchema = z.object({
  servingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  menuItemId: z.string().min(1),
});

export const createSubscriptionSchema = z.object({
  meals: z.array(subscriptionMealSchema).length(6, 'Subscription must have exactly 6 meals'),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

// ─── Meal Swap ──────────────────────────────────────────────────

export const swapMealSchema = z.object({
  cycleId: z.string().min(1),
  servingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  newMenuItemId: z.string().min(1),
});

export type SwapMealInput = z.infer<typeof swapMealSchema>;

// ─── Admin: Menu Item ───────────────────────────────────────────

export const menuItemSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().min(10).max(2000),
  ingredients: z.array(z.string().min(1)).min(1, 'At least one ingredient required'),
  calories: z.coerce.number().int().min(0).max(5000),
  protein: z.coerce.number().min(0).max(500),
  carbohydrates: z.coerce.number().min(0).max(500),
  fats: z.coerce.number().min(0).max(500),
  fiber: z.coerce.number().min(0).max(100),
  allergens: z.array(z.string()).default([]),
  image: z.string().default('/menu/placeholder.jpg'),
  priceInPaise: z.coerce.number().int().min(100),
  servingSizeMl: z.coerce.number().int().min(50).max(2000).default(250),
  isAvailable: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;

// ─── Admin: Capacity ────────────────────────────────────────────

export const dailyCapacitySchema = z.object({
  servingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  maxBowls: z.coerce.number().int().min(1).max(500),
  overrideReason: z.string().max(500).optional(),
});

export const capacityOverrideSchema = z.object({
  servingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  additionalBowls: z.coerce.number().int().min(1).max(10),
  reason: z.string().min(1).max(500),
});

// ─── Admin: Payment Verification ────────────────────────────────

export const verifyPaymentSchema = z.object({
  paymentId: z.string().optional(),
  orderId: z.string().optional(),
  subscriptionCycleId: z.string().optional(),
  transactionReference: z.string().max(200).optional(),
  action: z.enum(['verify', 'reject']),
});

// ─── Admin: Refund ──────────────────────────────────────────────

export const processRefundSchema = z.object({
  refundId: z.string(),
  action: z.enum(['approve', 'complete', 'reject']),
  transactionReference: z.string().max(200).optional(),
});
