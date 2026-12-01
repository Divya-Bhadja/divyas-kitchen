import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { createOrder, getUserOrders } from '@/lib/orders';
import { createOrderSchema } from '@/lib/validation';
import { notifyNewOrder } from '@/lib/email';
import { prisma } from '@/lib/db/prisma';
import { formatDateDisplay } from '@/lib/dates';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    // Check profile is complete
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.profileComplete) {
      return NextResponse.json({ success: false, error: 'Please complete your profile before ordering' }, { status: 400 });
    }

    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 });
    }

    const order = await createOrder(session.user.id, parsed.data);

    // Send email notification (non-blocking)
    notifyNewOrder({
      id: order.id,
      customerName: user.name || 'Customer',
      customerEmail: user.email || '',
      customerPhone: user.phone || '',
      servingDate: formatDateDisplay(order.servingDate),
      items: order.items.map(item => ({
        name: item.itemNameSnapshot,
        quantity: item.quantity,
        price: item.unitPriceInPaise * item.quantity,
      })),
      totalAmount: order.totalAmountInPaise,
      allergies: user.hasAllergies ? user.allergies : undefined,
      customAllergies: user.customAllergies ?? undefined,
    }).catch(console.error);

    return NextResponse.json({ success: true, data: { orderId: order.id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create order';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const orders = await getUserOrders(session.user.id);
    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error('Failed to fetch orders:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch orders' }, { status: 500 });
  }
}
