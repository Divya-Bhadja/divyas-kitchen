import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/helpers';
import { getAdminOrders } from '@/lib/orders';

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();
    const { searchParams } = new URL(request.url);
    const orders = await getAdminOrders({
      status: searchParams.get('status') || undefined,
      paymentStatus: searchParams.get('paymentStatus') || undefined,
      servingDate: searchParams.get('servingDate') || undefined,
      search: searchParams.get('search') || undefined,
    });
    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: msg.includes('Unauthorized') ? 403 : 500 });
  }
}
