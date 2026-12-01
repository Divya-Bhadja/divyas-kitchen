import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/helpers';
import { getRefunds } from '@/lib/refunds';

export async function GET() {
  try {
    await requireAdminApi();
    const refunds = await getRefunds();
    return NextResponse.json({ success: true, data: refunds });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed' }, { status: 500 });
  }
}
