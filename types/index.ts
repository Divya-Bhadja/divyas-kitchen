import type {
  User,
  MenuItem,
  Order,
  OrderItem,
  Subscription,
  SubscriptionCycle,
  SubscriptionMeal,
  Payment,
  DailyCapacity,
  Refund,
  AdminAuditLog,
  AppSetting,
} from '@prisma/client';

// Re-export Prisma types
export type {
  User,
  MenuItem,
  Order,
  OrderItem,
  Subscription,
  SubscriptionCycle,
  SubscriptionMeal,
  Payment,
  DailyCapacity,
  Refund,
  AdminAuditLog,
  AppSetting,
};

// ─── Extended types with relations ──────────────────────────────

export type OrderWithItems = Order & {
  items: (OrderItem & { menuItem: MenuItem })[];
  user: Pick<User, 'id' | 'name' | 'email' | 'phone' | 'age' | 'hasAllergies' | 'allergies' | 'customAllergies'>;
};

export type SubscriptionWithCycles = Subscription & {
  cycles: (SubscriptionCycle & {
    meals: (SubscriptionMeal & { menuItem: MenuItem })[];
  })[];
  user: Pick<User, 'id' | 'name' | 'email' | 'phone' | 'age' | 'hasAllergies' | 'allergies' | 'customAllergies'>;
};

export type CycleWithMeals = SubscriptionCycle & {
  meals: (SubscriptionMeal & { menuItem: MenuItem })[];
  subscription: Subscription & {
    user: Pick<User, 'id' | 'name' | 'email' | 'phone' | 'age' | 'hasAllergies' | 'allergies' | 'customAllergies'>;
  };
};

// ─── API Types ──────────────────────────────────────────────────

export interface CartItem {
  menuItemId: string;
  quantity: number;
}

export interface CreateOrderInput {
  servingDate: string; // ISO date string
  items: CartItem[];
}

export interface CreateSubscriptionInput {
  meals: {
    servingDate: string;
    menuItemId: string;
  }[];
}

export interface SwapMealInput {
  cycleId: string;
  servingDate: string;
  newMenuItemId: string;
}

// ─── Capacity Types ─────────────────────────────────────────────

export interface CapacityInfo {
  date: string;
  maxBowls: number;
  committedBowls: number;
  pendingBowls: number;
  remainingBowls: number;
  isAvailable: boolean;
  overrideActive: boolean;
}

// ─── Kitchen Preparation Types ──────────────────────────────────

export interface KitchenPrepItem {
  menuItemName: string;
  totalQuantity: number;
  orders: {
    customerName: string;
    customerPhone: string;
    quantity: number;
    orderType: 'single' | 'subscription';
    allergies: string[];
    customAllergies: string | null;
    orderId: string;
  }[];
}

export interface KitchenPrepDay {
  date: string;
  totalBowls: number;
  items: KitchenPrepItem[];
}

// ─── Customer Profile Types ─────────────────────────────────────

export type AllergyOption = 'Dairy' | 'Nuts' | 'Gluten' | 'Soy' | 'Chickpeas';

export type FitnessGoal =
  | 'Fat Loss'
  | 'Muscle Gain'
  | 'Weight Gain'
  | 'Lean Maintenance'
  | 'Do not want to disclose';

// ─── Admin Report Types ─────────────────────────────────────────

export interface RevenueReport {
  totalRevenue: number;
  singleOrderRevenue: number;
  subscriptionRevenue: number;
  refundTotal: number;
  netRevenue: number;
}

export interface PopularItemReport {
  menuItemId: string;
  name: string;
  totalQuantity: number;
  totalRevenue: number;
}

// ─── API Response Types ─────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
