'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { NutritionBar } from '@/components/menu/NutritionBar';
import { formatPrice } from '@/lib/utils';
import type { MenuItem } from '@prisma/client';

interface MenuCardProps {
  item: MenuItem;
  onAddToOrder?: (itemId: string) => void;
}

export function MenuCard({ item, onAddToOrder }: MenuCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-surface overflow-hidden transition-shadow hover:shadow-md">
      {/* Image Placeholder */}
      <div className="relative h-44 bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
        <span className="text-5xl">🥗</span>
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-cream/80 flex items-center justify-center">
            <span className="text-sm font-medium text-muted">Currently Unavailable</span>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Name and Price */}
        <div className="flex justify-between items-start">
          <h3 className="font-[family-name:var(--font-heading)] text-base text-primary leading-tight">{item.name}</h3>
          <span className="text-base font-semibold text-accent ml-2 whitespace-nowrap">{formatPrice(item.priceInPaise)}</span>
        </div>

        {/* Description */}
        <p className="text-sm text-muted leading-relaxed">{item.description}</p>

        {/* Serving Size */}
        <p className="text-xs text-muted">{item.servingSizeMl}ml serving</p>

        {/* Compact Macros */}
        <div className="space-y-1.5">
          <NutritionBar label="Cal" value={item.calories} unit="" max={500} color="bg-accent" />
          <NutritionBar label="Protein" value={item.protein} unit="g" max={40} color="bg-success" />
          <NutritionBar label="Carbs" value={item.carbohydrates} unit="g" max={60} color="bg-warning" />
          <NutritionBar label="Fats" value={item.fats} unit="g" max={40} color="bg-primary/60" />
          <NutritionBar label="Fiber" value={item.fiber} unit="g" max={20} color="bg-success/70" />
        </div>

        {/* Allergens */}
        {item.allergens.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <AlertTriangle className="h-3.5 w-3.5 text-warning flex-shrink-0" />
            {item.allergens.map(a => (
              <Badge key={a} variant="warning">{a}</Badge>
            ))}
          </div>
        )}

        {/* Expandable Details */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-accent hover:text-accent-hover transition-colors"
        >
          {expanded ? 'Less details' : 'Ingredients & details'}
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {expanded && (
          <div className="space-y-2 pt-1 border-t border-border">
            <div>
              <p className="text-xs font-medium text-primary mb-1">Ingredients</p>
              <p className="text-xs text-muted">{item.ingredients.join(', ')}</p>
            </div>
            <p className="text-[10px] text-muted italic">* Nutritional values are estimates and may vary.</p>
          </div>
        )}

        {/* Action */}
        {item.isAvailable && onAddToOrder && (
          <Button
            size="sm"
            className="w-full mt-2"
            onClick={() => onAddToOrder(item.id)}
          >
            Add to Order
          </Button>
        )}
      </div>
    </div>
  );
}
