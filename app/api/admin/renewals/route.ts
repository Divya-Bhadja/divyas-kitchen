import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/helpers';
import { getUpcomingRenewals } from '@/lib/subscriptions';

export async function GET() {
  try {
    await requireAdminApi();
    const renewals = await getUpcomingRenewals();
    return NextResponse.json({ success: true, data: renewals });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
