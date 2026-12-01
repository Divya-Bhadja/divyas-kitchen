import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/helpers';
import { getPendingPayments } from '@/lib/payments';

export async function GET() {
  try {
    await requireAdminApi();
    const payments = await getPendingPayments();
    return NextResponse.json({ success: true, data: payments });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed' }, { status: 500 });
  }
}
