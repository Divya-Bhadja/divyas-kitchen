'use server';

import { requireAdminApi } from '@/lib/auth/helpers';
import { verifyOrderPayment, rejectOrder, verifySubscriptionPayment } from '@/lib/payments';
import { completeRefund } from '@/lib/refunds';
import { prisma } from '@/lib/db/prisma';
import { menuItemSchema } from '@/lib/validation';
import { slugify } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

export async function confirmOrderPayment(orderId: string, transactionRef?: string) {
  const session = await requireAdminApi();
  try {
    await verifyOrderPayment(orderId, session.user!.email!, transactionRef);
    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}

export async function rejectOrderAction(orderId: string, reason?: string) {
  const session = await requireAdminApi();
  try {
    await rejectOrder(orderId, session.user!.email!, reason);
    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}

export async function confirmSubscriptionPayment(cycleId: string, transactionRef?: string) {
  const session = await requireAdminApi();
  try {
    await verifySubscriptionPayment(cycleId, session.user!.email!, transactionRef);
    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}

export async function createMenuItemAction(formData: FormData) {
  await requireAdminApi();
  const raw = {
    name: formData.get('name') as string,
    description: formData.get('description') as string,
    ingredients: (formData.get('ingredients') as string).split(',').map(s => s.trim()).filter(Boolean),
    calories: Number(formData.get('calories')),
    protein: Number(formData.get('protein')),
    carbohydrates: Number(formData.get('carbohydrates')),
    fats: Number(formData.get('fats')),
    fiber: Number(formData.get('fiber')),
    allergens: (formData.get('allergens') as string || '').split(',').map(s => s.trim()).filter(Boolean),
    image: (formData.get('image') as string) || '/menu/placeholder.jpg',
    priceInPaise: Number(formData.get('priceInPaise')),
    servingSizeMl: Number(formData.get('servingSizeMl')) || 250,
    isAvailable: formData.get('isAvailable') === 'true',
    displayOrder: Number(formData.get('displayOrder')) || 0,
  };

  const parsed = menuItemSchema.safeParse(raw);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message || 'Validation failed' };

  try {
    await prisma.menuItem.create({
      data: { ...parsed.data, slug: slugify(parsed.data.name) },
    });
    revalidatePath('/admin/menu');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}

export async function updateMenuItemAction(id: string, formData: FormData) {
  await requireAdminApi();
  const raw = {
    name: formData.get('name') as string,
    description: formData.get('description') as string,
    ingredients: (formData.get('ingredients') as string).split(',').map(s => s.trim()).filter(Boolean),
    calories: Number(formData.get('calories')),
    protein: Number(formData.get('protein')),
    carbohydrates: Number(formData.get('carbohydrates')),
    fats: Number(formData.get('fats')),
    fiber: Number(formData.get('fiber')),
    allergens: (formData.get('allergens') as string || '').split(',').map(s => s.trim()).filter(Boolean),
    image: (formData.get('image') as string) || '/menu/placeholder.jpg',
    priceInPaise: Number(formData.get('priceInPaise')),
    servingSizeMl: Number(formData.get('servingSizeMl')) || 250,
    isAvailable: formData.get('isAvailable') === 'true',
    displayOrder: Number(formData.get('displayOrder')) || 0,
  };

  const parsed = menuItemSchema.safeParse(raw);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message || 'Validation failed' };

  try {
    await prisma.menuItem.update({ where: { id }, data: { ...parsed.data, slug: slugify(parsed.data.name) } });
    revalidatePath('/admin/menu');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}

export async function toggleMenuAvailability(id: string) {
  await requireAdminApi();
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) return { success: false, error: 'Item not found' };
  await prisma.menuItem.update({ where: { id }, data: { isAvailable: !item.isAvailable } });
  revalidatePath('/admin/menu');
  return { success: true };
}

export async function archiveMenuItemAction(id: string) {
  const session = await requireAdminApi();
  await prisma.menuItem.update({ where: { id }, data: { isArchived: true, isAvailable: false } });
  await prisma.adminAuditLog.create({
    data: { adminEmail: session.user!.email!, action: 'ARCHIVE_MENU_ITEM', entityType: 'MenuItem', entityId: id },
  });
  revalidatePath('/admin/menu');
  return { success: true };
}

export async function updateCapacityAction(date: string, maxBowls: number, reason?: string) {
  await requireAdminApi();
  await prisma.dailyCapacity.upsert({
    where: { servingDate: new Date(date) },
    update: { maxBowls, overrideReason: reason },
    create: { servingDate: new Date(date), maxBowls, overrideReason: reason },
  });
  revalidatePath('/admin/capacity');
  return { success: true };
}

export async function addCapacityOverrideAction(date: string, additionalBowls: number, reason: string) {
  const session = await requireAdminApi();
  await prisma.capacityOverride.create({
    data: { servingDate: new Date(date), additionalBowls, reason, adminUserId: session.user!.id! },
  });
  await prisma.adminAuditLog.create({
    data: {
      adminEmail: session.user!.email!,
      action: 'CAPACITY_OVERRIDE',
      entityType: 'CapacityOverride',
      entityId: date,
      details: JSON.stringify({ additionalBowls, reason }),
    },
  });
  revalidatePath('/admin/capacity');
  return { success: true };
}

export async function updateSettingAction(key: string, value: string) {
  await requireAdminApi();
  await prisma.appSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  revalidatePath('/admin/settings');
  return { success: true };
}

export async function completeRefundAction(refundId: string, transactionRef?: string) {
  const session = await requireAdminApi();
  try {
    await completeRefund(refundId, session.user!.email!, transactionRef);
    revalidatePath('/admin/payments');
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed' };
  }
}
