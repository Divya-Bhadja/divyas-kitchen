'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { updateSettingAction } from '@/app/admin/actions';
import { formatPrice } from '@/lib/utils';

interface Setting { key: string; value: string; }

const settingsConfig = [
  { key: 'default_daily_capacity', label: 'Default Daily Capacity (bowls)', type: 'number' },
  { key: 'weekly_subscription_price', label: 'Weekly Subscription Price (paise)', type: 'number', format: (v: string) => formatPrice(parseInt(v)) },
  { key: 'max_override_bowls', label: 'Max Over-Capacity Override (bowls)', type: 'number' },
  { key: 'upi_qr_image', label: 'UPI QR Image Path', type: 'text' },
  { key: 'ordering_cutoff_hours', label: 'Ordering Cutoff (hours ahead)', type: 'number' },
  { key: 'serving_start_time', label: 'Serving Start Time', type: 'text' },
  { key: 'serving_end_time', label: 'Serving End Time', type: 'text' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/admin/settings').then(r => r.json()).then(res => {
      if (res.success) setSettings(res.data);
      setLoading(false);
    });
  }, []);

  const handleSave = (key: string) => {
    startTransition(async () => {
      const result = await updateSettingAction(key, editValue);
      setMessage(result.success ? 'Setting updated!' : 'Failed');
      setEditing(null);
      // Refresh
      const res = await fetch('/api/admin/settings').then(r => r.json());
      if (res.success) setSettings(res.data);
    });
  };

  if (loading) return <div className="py-10 text-center text-muted">Loading settings...</div>;

  return (
    <div>
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-primary mb-6">Settings</h1>
      {message && <div className="mb-4 p-3 bg-surface border border-border rounded-md text-sm">{message}</div>}

      <div className="space-y-3">
        {settingsConfig.map(config => {
          const setting = settings.find(s => s.key === config.key);
          const value = setting?.value || '';
          const displayValue = config.format ? config.format(value) : value;

          return (
            <Card key={config.key}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <CardTitle className="text-sm">{config.label}</CardTitle>
                  <p className="text-sm text-muted">{displayValue || 'Not set'}</p>
                </div>
                {editing === config.key ? (
                  <div className="flex gap-2 items-end">
                    <Input
                      type={config.type}
                      value={editValue}
                      onChange={e => setEditValue(e.target.value)}
                      className="w-40"
                    />
                    <Button size="sm" onClick={() => handleSave(config.key)} disabled={isPending}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => { setEditing(config.key); setEditValue(value); }}>
                    Edit
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
