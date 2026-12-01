import { requireAdmin } from '@/lib/auth/helpers';
import { AdminSidebar } from '@/components/admin/AdminSidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="flex h-screen bg-cream">
      <AdminSidebar adminEmail={session.user?.email || ''} />
      <main className="flex-1 overflow-auto p-4 md:p-6 pt-14 md:pt-6">
        {children}
      </main>
    </div>
  );
}
