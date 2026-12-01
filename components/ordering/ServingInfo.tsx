import { Clock, Calendar, Leaf } from 'lucide-react';

export function ServingInfo() {
  return (
    <section className="py-10 px-4 bg-surface">
      <div className="mx-auto max-w-4xl">
        <h2 className="font-[family-name:var(--font-heading)] text-xl text-primary text-center mb-6">Serving Information</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-accent mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-primary">Monday – Saturday</p>
              <p className="text-xs text-muted mt-0.5">Sunday is our rest day. You can still browse and order on Sundays for upcoming days.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-accent mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-primary">6:00 AM – 8:00 AM</p>
              <p className="text-xs text-muted mt-0.5">Fresh morning preparation. Order 2–5 days in advance to secure your bowl.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Leaf className="h-5 w-5 text-accent mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-primary">Limited Daily Preparation</p>
              <p className="text-xs text-muted mt-0.5">We prepare a limited number of fresh bowls each day. Order early to guarantee your serving.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
