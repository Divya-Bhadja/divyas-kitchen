import { Resend } from 'resend';

const ADMIN_EMAIL = process.env.ADMIN_EMAILS?.split(',')[0]?.trim() || '';
const FROM_EMAIL = process.env.EMAIL_FROM || "Divya's Kitchen <noreply@divyaskitchen.com>";

interface EmailOptions { to: string; subject: string; html: string; }

async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) { console.warn('[Email] No RESEND_API_KEY. Skipping.'); return false; }
    const resend = new Resend(apiKey);
    await resend.emails.send({ from: FROM_EMAIL, to: options.to, subject: options.subject, html: options.html });
    return true;
  } catch (error) { console.error('[Email] Failed:', error); return false; }
}

export async function notifyNewOrder(order: {
  id: string; customerName: string; customerEmail: string; customerPhone: string;
  servingDate: string; items: { name: string; quantity: number; price: number }[];
  totalAmount: number; allergies?: string[]; customAllergies?: string;
}) {
  const itemsHtml = order.items.map(i => `<li>${i.name} × ${i.quantity} — ₹${i.price / 100}</li>`).join('');
  const allergyHtml = order.allergies?.length
    ? `<p style="color:#C26D4A;font-weight:bold;">⚠️ Allergies: ${order.allergies.join(', ')}${order.customAllergies ? ` (${order.customAllergies})` : ''}</p>` : '';
  return sendEmail({
    to: ADMIN_EMAIL,
    subject: `New Order #${order.id.slice(-6)} — ${order.customerName}`,
    html: `<div style="font-family:sans-serif;max-width:600px;"><h2 style="color:#1E352F;">New Order Received</h2><p><strong>Customer:</strong> ${order.customerName}</p><p><strong>Email:</strong> ${order.customerEmail}</p><p><strong>Phone:</strong> ${order.customerPhone}</p><p><strong>Serving Date:</strong> ${order.servingDate}</p>${allergyHtml}<h3>Items:</h3><ul>${itemsHtml}</ul><p><strong>Total:</strong> ₹${order.totalAmount / 100}</p><p style="color:#C26D4A;"><strong>Payment Status:</strong> Pending Verification</p></div>`,
  });
}

export async function notifyNewSubscription(sub: {
  id: string; customerName: string; customerEmail: string; customerPhone: string;
  startDate: string; weeklyPrice: number; meals: { day: string; name: string }[];
  allergies?: string[]; customAllergies?: string;
}) {
  const mealsHtml = sub.meals.map(m => `<li>${m.day}: ${m.name}</li>`).join('');
  const allergyHtml = sub.allergies?.length
    ? `<p style="color:#C26D4A;font-weight:bold;">⚠️ Allergies: ${sub.allergies.join(', ')}${sub.customAllergies ? ` (${sub.customAllergies})` : ''}</p>` : '';
  return sendEmail({
    to: ADMIN_EMAIL,
    subject: `New Subscription — ${sub.customerName}`,
    html: `<div style="font-family:sans-serif;max-width:600px;"><h2 style="color:#1E352F;">New Subscription Request</h2><p><strong>Customer:</strong> ${sub.customerName}</p><p><strong>Email:</strong> ${sub.customerEmail}</p><p><strong>Phone:</strong> ${sub.customerPhone}</p><p><strong>Starts:</strong> ${sub.startDate}</p><p><strong>Weekly Price:</strong> ₹${sub.weeklyPrice / 100}</p>${allergyHtml}<h3>Meals:</h3><ul>${mealsHtml}</ul><p style="color:#C26D4A;">Payment: Pending Verification</p></div>`,
  });
}

export async function notifyOrderConfirmed(order: { customerEmail: string; customerName: string; orderId: string; servingDate: string; totalAmount: number; }) {
  return sendEmail({
    to: order.customerEmail,
    subject: `Order Confirmed — Divya's Kitchen`,
    html: `<div style="font-family:sans-serif;max-width:600px;"><h2 style="color:#1E352F;">Your Order is Confirmed! 🥗</h2><p>Hi ${order.customerName},</p><p>Your order <strong>#${order.orderId.slice(-6)}</strong> has been confirmed.</p><p><strong>Serving:</strong> ${order.servingDate}</p><p><strong>Amount:</strong> ₹${order.totalAmount / 100}</p><p>Ready for pickup <strong>6:00 AM – 8:00 AM</strong>.</p></div>`,
  });
}

export async function notifySubscriptionActivated(sub: { customerEmail: string; customerName: string; startDate: string; weeklyPrice: number; }) {
  return sendEmail({
    to: sub.customerEmail,
    subject: `Subscription Activated — Divya's Kitchen`,
    html: `<div style="font-family:sans-serif;max-width:600px;"><h2 style="color:#1E352F;">Subscription Active! 🥗</h2><p>Hi ${sub.customerName},</p><p>Your weekly subscription starts <strong>${sub.startDate}</strong>.</p><p>6 fresh meals, Mon–Sat, 6–8 AM.</p></div>`,
  });
}

export async function notifyOrderRejected(order: { customerEmail: string; customerName: string; orderId: string; reason?: string; }) {
  return sendEmail({
    to: order.customerEmail,
    subject: `Order Update — Divya's Kitchen`,
    html: `<div style="font-family:sans-serif;max-width:600px;"><h2 style="color:#1E352F;">Order Update</h2><p>Hi ${order.customerName},</p><p>Order <strong>#${order.orderId.slice(-6)}</strong> could not be confirmed.</p>${order.reason ? `<p><strong>Reason:</strong> ${order.reason}</p>` : ''}<p>Please contact us with questions.</p></div>`,
  });
}
