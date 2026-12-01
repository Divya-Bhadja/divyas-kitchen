import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { prisma } from '@/lib/db/prisma';
import { customerProfileSchema } from '@/lib/validation';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true, name: true, email: true, image: true,
        phone: true, age: true, hasAllergies: true, allergies: true,
        customAllergies: true, fitnessGoal: true, hasTrainer: true,
        trainerName: true, dietPlanDetails: true, profileComplete: true,
      },
    });
    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error('Failed to fetch profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch profile' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = customerProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 });
    }

    const data = parsed.data;
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: data.name,
        phone: data.phone,
        age: data.age,
        hasAllergies: data.hasAllergies,
        allergies: data.hasAllergies ? data.allergies : [],
        customAllergies: data.hasAllergies ? data.customAllergies : null,
        fitnessGoal: data.fitnessGoal,
        hasTrainer: data.hasTrainer,
        trainerName: data.hasTrainer ? data.trainerName : null,
        dietPlanDetails: data.hasTrainer ? data.dietPlanDetails : null,
        profileComplete: true,
      },
    });

    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error('Failed to update profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 });
  }
}
