import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { VERDICT_META } from '../lib/format';
import type { Verdict } from '../types/analysis';

interface VerdictBadgeProps {
  verdict: Verdict;
  size?: 'sm' | 'md';
}

const ICONS = {
  suitable: CheckCircle2,
  suitable_with_improvements: TrendingUp,
  not_recommended: AlertCircle,
} as const;

export function VerdictBadge({ verdict, size = 'md' }: VerdictBadgeProps) {
  const meta = VERDICT_META[verdict];
  const Icon = ICONS[verdict];

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border font-semibold ${meta.badgeClass} ${
        size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
      }`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={2.1} />
      {meta.label}
    </span>
  );
}
