import { cn } from '@/lib/utils';
import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label htmlFor={id} className="block text-sm font-medium text-primary">{label}</label>}
      <input
        ref={ref}
        id={id}
        className={cn(
          'w-full rounded-md border border-border bg-cream px-3 py-2 text-sm text-body placeholder:text-muted',
          'focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent',
          error && 'border-danger focus:ring-danger',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';
export { Input };
