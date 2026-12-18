import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="no-print border-t border-line/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          <span className="font-display text-[17px] text-ink">DatePe</span>
          <span className="ml-2">Photo Coach · Frontend Engineer Assignment</span>
        </p>
        <p className="flex items-start gap-1.5 leading-relaxed">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
          Photos are processed in memory and never stored.
        </p>
      </div>
    </footer>
  );
}
