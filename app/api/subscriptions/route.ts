import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { createSubscription, getUserSubscriptions, swapMeal, cancelSubscription, getDefaultMealAllocation, getSubscriptionPrice } from '@/lib/subscriptions';
import { createSubscriptionSchema, swapMealSchema } from '@/lib/validation';
import { notifyNewSubscription } from '@/lib/email';
import { prisma } from '@/lib/db/prisma';
import { getNextMonday, getDayName, formatDateDisplay } from '@/lib/dates';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.profileComplete) {
      return NextResponse.json({ success: false, error: 'Please complete your profile first' }, { status: 400 });
    }

    const body = await request.json();

    // Handle meal swap
    if (body.action === 'swap') {
      const parsed = swapMealSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 });
      const updated = await swapMeal(session.user.id, parsed.data);
      return NextResponse.json({ success: true, data: updated });
    }

    // Handle cancellation
    if (body.action === 'cancel') {
      const { subscriptionId } = body;
      if (!subscriptionId) return NextResponse.json({ success: false, error: 'Subscription ID required' }, { status: 400 });
      const result = await cancelSubscription(subscriptionId, session.user.id);
      return NextResponse.json({ success: true, data: result });
    }

    // Create new subscription
    const parsed = createSubscriptionSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 });

    const result = await createSubscription(session.user.id, parsed.data);
    const startMonday = getNextMonday();

    // Send notification (non-blocking)
    notifyNewSubscription({
      id: result.subscription.id,
      customerName: user.name || 'Customer',
      customerEmail: user.email || '',
      customerPhone: user.phone || '',
      startDate: formatDateDisplay(startMonday),
      weeklyPrice: result.cycle.weeklyPriceInPaise,
      meals: result.cycle.meals.map(m => ({
        day: getDayName(m.servingDate.toISOString().split('T')[0]),
        name: m.itemNameSnapshot,
      })),
      allergies: user.hasAllergies ? user.allergies : undefined,
      customAllergies: user.customAllergies ?? undefined,
    }).catch(console.error);

    return NextResponse.json({ success: true, data: { subscriptionId: result.subscription.id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to process request';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);

    // Get default meal allocation for new subscription
    if (searchParams.get('defaults') === 'true') {
      const startMonday = getNextMonday();
      const [defaults, price] = await Promise.all([
        getDefaultMealAllocation(startMonday),
        getSubscriptionPrice(),
      ]);
      return NextResponse.json({
        success: true,
        data: { startMonday, meals: defaults, weeklyPriceInPaise: price },
      });
    }

    const subscriptions = await getUserSubscriptions(session.user.id);
    return NextResponse.json({ success: true, data: subscriptions });
  } catch (error) {
    console.error('Failed to fetch subscriptions:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch subscriptions' }, { status: 500 });
  }
}
