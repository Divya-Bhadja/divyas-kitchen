'use client';

interface NutritionBarProps {
  label: string;
  value: number;
  unit: string;
  max: number;
  color?: string;
}

export function NutritionBar({ label, value, unit, max, color = 'bg-accent' }: NutritionBarProps) {
  const percentage = Math.min((value / max) * 100, 100);

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 text-muted font-medium">{label}</span>
      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} />
      </div>
      <span className="w-10 text-right text-body font-medium">{value}{unit}</span>
    </div>
  );
}
