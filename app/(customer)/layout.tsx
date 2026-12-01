import { auth } from '@/lib/auth/config';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={session?.user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
