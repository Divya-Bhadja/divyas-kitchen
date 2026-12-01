export function Footer() {
  return (
    <footer className="border-t border-border bg-surface mt-auto">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <p className="font-[family-name:var(--font-heading)] text-lg text-primary">Divya&apos;s Kitchen</p>
            <p className="text-sm text-muted mt-1">Freshly Prepared. Thoughtfully Served.</p>
          </div>
          <div className="text-sm text-muted space-y-1 text-right">
            <p>Monday – Saturday · 6:00 AM – 8:00 AM</p>
            <p>250ml Bagasse Bowl · Wooden Spoon</p>
          </div>
        </div>
        <div className="border-t border-border mt-6 pt-4">
          <p className="text-xs text-muted text-center">© {new Date().getFullYear()} Divya&apos;s Kitchen. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
