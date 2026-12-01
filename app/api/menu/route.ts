import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all');

    const where = all === 'true'
      ? { isArchived: false }
      : { isAvailable: true, isArchived: false };

    const menuItems = await prisma.menuItem.findMany({
      where,
      orderBy: { displayOrder: 'asc' },
    });
    return NextResponse.json({ success: true, data: menuItems });
  } catch (error) {
    console.error('Failed to fetch menu:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch menu' }, { status: 500 });
  }
}
