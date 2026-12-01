import { getKitchenPreparation } from '@/lib/orders/kitchen';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AlertTriangle } from 'lucide-react';

export default async function KitchenPage() {
  const prepDays = await getKitchenPreparation();

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Kitchen Preparation</h1>

      {prepDays.length === 0 ? (
        <Card><p className="text-sm text-muted text-center py-6">No preparation requirements found for upcoming days.</p></Card>
      ) : (
        <div className="space-y-6">
          {prepDays.map(day => {
            const dateLabel = new Date(day.date + 'T00:00:00').toLocaleDateString('en-IN', {
              weekday: 'long', day: 'numeric', month: 'long',
            });
            return (
              <Card key={day.date}>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle>{dateLabel}</CardTitle>
                  <Badge variant="accent">{day.totalBowls} Bowls</Badge>
                </div>

                {day.items.length === 0 ? (
                  <p className="text-sm text-muted">No confirmed orders for this day.</p>
                ) : (
                  <div className="space-y-4">
                    {day.items.map(item => (
                      <div key={item.menuItemName} className="border-b border-border pb-3 last:border-0 last:pb-0">
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="text-sm font-semibold text-primary">{item.menuItemName}</h3>
                          <span className="text-sm font-bold text-accent">{item.totalQuantity}</span>
                        </div>
                        <div className="space-y-1.5">
                          {item.orders.map((order, idx) => (
                            <div key={idx} className="flex items-start justify-between text-xs bg-cream rounded p-2">
                              <div className="flex-1">
                                <span className="font-medium">{order.customerName}</span>
                                <span className="text-muted ml-2">{order.customerPhone}</span>
                                <Badge variant={order.orderType === 'subscription' ? 'accent' : 'default'} className="ml-2">
                                  {order.orderType === 'subscription' ? 'Sub' : 'Single'}
                                </Badge>
                                {order.allergies.length > 0 && (
                                  <div className="flex items-center gap-1 mt-1">
                                    <AlertTriangle className="h-3 w-3 text-warning" />
                                    <span className="text-warning font-medium">
                                      Allergies: {order.allergies.join(', ')}
                                      {order.customAllergies && ` (${order.customAllergies})`}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <span className="font-medium ml-2">×{order.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
