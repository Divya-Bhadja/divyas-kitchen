// Admin refunds page redirects to payments page which has refunds tab
import { redirect } from 'next/navigation';
export default function RefundsPage() {
  redirect('/admin/payments');
}
