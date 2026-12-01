import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/helpers';
import { prisma } from '@/lib/db/prisma';

export async function GET() {
  try {
    await requireAdminApi();
    const settings = await prisma.appSetting.findMany();
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed' }, { status: 500 });
  }
}
