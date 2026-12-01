import { NextRequest, NextResponse } from 'next/server';
import { getRemainingCapacity } from '@/lib/capacity';
import { getEligibleServingDates } from '@/lib/dates';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    if (date) {
      const capacity = await getRemainingCapacity(date);
      return NextResponse.json({ success: true, data: capacity });
    }

    // Return capacity for all eligible dates
    const eligibleDates = getEligibleServingDates();
    const capacities = await Promise.all(
      eligibleDates.map(d => getRemainingCapacity(d))
    );
    return NextResponse.json({ success: true, data: capacities });
  } catch (error) {
    console.error('Failed to fetch capacity:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch capacity' }, { status: 500 });
  }
}
