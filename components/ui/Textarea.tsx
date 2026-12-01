import { cn } from '@/lib/utils';
import { TextareaHTMLAttributes, forwardRef } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label htmlFor={id} className="block text-sm font-medium text-primary">{label}</label>}
      <textarea
        ref={ref}
        id={id}
        className={cn(
          'w-full rounded-md border border-border bg-cream px-3 py-2 text-sm text-body placeholder:text-muted min-h-[80px]',
          'focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent',
          error && 'border-danger',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
);
Textarea.displayName = 'Textarea';
export { Textarea };
