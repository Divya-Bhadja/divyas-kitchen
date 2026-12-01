'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatPrice } from '@/lib/utils';
import { createMenuItemAction, toggleMenuAvailability, archiveMenuItemAction } from '@/app/admin/actions';

interface MenuItem {
  id: string; name: string; slug: string; description: string; ingredients: string[];
  calories: number; protein: number; carbohydrates: number; fats: number; fiber: number;
  allergens: string[]; priceInPaise: number; servingSizeMl: number; isAvailable: boolean;
  isArchived: boolean; displayOrder: number;
}

export default function MenuManagementPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  const fetchItems = () => {
    fetch('/api/menu?all=true').then(r => r.json()).then(res => {
      if (res.success) setItems(res.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchItems(); }, []);

  const handleToggle = (id: string) => {
    startTransition(async () => {
      await toggleMenuAvailability(id);
      fetchItems();
    });
  };

  const handleArchive = (id: string) => {
    if (!confirm('Archive this menu item? It will be hidden from customers but preserved in order history.')) return;
    startTransition(async () => {
      await archiveMenuItemAction(id);
      fetchItems();
    });
  };

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await createMenuItemAction(form);
      setMessage(result.success ? 'Menu item created!' : result.error || 'Failed');
      if (result.success) { setShowAdd(false); fetchItems(); }
    });
  };

  if (loading) return <div className="py-10 text-center text-muted">Loading menu...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary">Menu Management</h1>
        <Button size="sm" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Cancel' : 'Add Item'}</Button>
      </div>

      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      {showAdd && (
        <Card className="mb-6">
          <CardTitle className="text-sm mb-4">New Menu Item</CardTitle>
          <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input name="name" label="Name" required />
            <Input name="priceInPaise" label="Price (paise)" type="number" required placeholder="15000" />
            <div className="md:col-span-2"><Input name="description" label="Description" required /></div>
            <Input name="ingredients" label="Ingredients (comma-separated)" required />
            <Input name="allergens" label="Allergens (comma-separated)" />
            <Input name="calories" label="Calories" type="number" required />
            <Input name="protein" label="Protein (g)" type="number" step="0.1" required />
            <Input name="carbohydrates" label="Carbs (g)" type="number" step="0.1" required />
            <Input name="fats" label="Fats (g)" type="number" step="0.1" required />
            <Input name="fiber" label="Fiber (g)" type="number" step="0.1" required />
            <Input name="servingSizeMl" label="Serving Size (ml)" type="number" defaultValue="250" />
            <Input name="displayOrder" label="Display Order" type="number" defaultValue="0" />
            <input type="hidden" name="isAvailable" value="true" />
            <input type="hidden" name="image" value="/menu/placeholder.jpg" />
            <div className="md:col-span-2">
              <Button type="submit" disabled={isPending}>Create Menu Item</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-3">
        {items.map(item => (
          <Card key={item.id} className={item.isArchived ? 'opacity-50' : ''}>
            <div className="flex flex-col sm:flex-row justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-primary">{item.name}</h3>
                  {!item.isAvailable && <Badge variant="warning">Paused</Badge>}
                  {item.isArchived && <Badge variant="danger">Archived</Badge>}
                </div>
                <p className="text-xs text-muted mt-0.5">{item.description.slice(0, 80)}...</p>
                <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                  <span>{formatPrice(item.priceInPaise)}</span>
                  <span>·</span>
                  <span>{item.calories}cal</span>
                  <span>{item.protein}g protein</span>
                  <span>{item.servingSizeMl}ml</span>
                </div>
                {item.allergens.length > 0 && (
                  <div className="flex gap-1 mt-1">{item.allergens.map(a => <Badge key={a} variant="warning">{a}</Badge>)}</div>
                )}
              </div>
              {!item.isArchived && (
                <div className="flex gap-2 items-start">
                  <Button size="sm" variant={item.isAvailable ? 'secondary' : 'primary'} onClick={() => handleToggle(item.id)} disabled={isPending}>
                    {item.isAvailable ? 'Pause' : 'Activate'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleArchive(item.id)} disabled={isPending}>Archive</Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
