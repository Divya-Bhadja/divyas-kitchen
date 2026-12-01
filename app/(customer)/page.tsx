import { prisma } from '@/lib/db/prisma';
import { MenuCard } from '@/components/menu/MenuCard';
import { OrderingSection } from '@/components/ordering/OrderingSection';
import { ServingInfo } from '@/components/ordering/ServingInfo';
import { formatPrice } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const menuItems = await prisma.menuItem.findMany({
    where: { isArchived: false },
    orderBy: { displayOrder: 'asc' },
  });

  const subscriptionSetting = await prisma.appSetting.findUnique({
    where: { key: 'weekly_subscription_price' },
  });
  const weeklyPrice = subscriptionSetting ? parseInt(subscriptionSetting.value, 10) : 60000;

  return (
    <>
      {/* Hero */}
      <section className="py-14 px-4 text-center">
        <div className="mx-auto max-w-2xl">
          <h1 className="font-[family-name:var(--font-heading)] text-3xl md:text-4xl text-primary mb-3 leading-tight">
            Freshly Prepared. Thoughtfully Served.
          </h1>
          <p className="text-base text-muted mb-5 leading-relaxed">
            Fresh salads prepared for your fitness routine.<br className="hidden sm:block" />
            Available Monday to Saturday, 6 AM – 8 AM.
          </p>
          <div className="inline-flex items-center gap-2 bg-surface border border-border rounded-full px-4 py-2 text-xs text-muted">
            <span>250ml Bagasse Bowl</span>
            <span className="text-border">·</span>
            <span>Wooden Spoon</span>
            <span className="text-border">·</span>
            <span>Fresh Morning Preparation</span>
          </div>
        </div>
      </section>

      {/* Menu */}
      <section className="py-8 px-4" id="menu">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-8">
            <h2 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-1">Our Salads</h2>
            <p className="text-sm text-muted">
              Each bowl {formatPrice(menuItems[0]?.priceInPaise || 15000)} · Weekly subscription {formatPrice(weeklyPrice)} for 6 meals
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {menuItems.map(item => (
              <MenuCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* Ordering Options */}
      <OrderingSection />

      {/* Serving Info */}
      <ServingInfo />
    </>
  );
}
