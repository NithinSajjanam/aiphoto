import type { Verdict } from '../types/analysis';

export function formatScore(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

export function formatPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const VERDICT_META: Record<
  Verdict,
  {
    label: string;
    title: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  suitable: {
    label: 'Suitable',
    title: 'Ready for a primary profile spot.',
    badgeClass: 'border-sage/20 bg-sage-soft text-sage',
    dotClass: 'bg-sage',
  },
  suitable_with_improvements: {
    label: 'Suitable with improvements',
    title: 'A solid base with a few fixes.',
    badgeClass: 'border-amber/20 bg-amber-soft text-amber',
    dotClass: 'bg-amber',
  },
  not_recommended: {
    label: 'Not recommended',
    title: 'Pick a different photo for your primary spot.',
    badgeClass: 'border-danger/15 bg-danger-soft text-danger',
    dotClass: 'bg-danger',
  },
};

export function scoreBarClass(score: number): string {
  if (score >= 8) return 'bg-sage';
  if (score >= 6) return 'bg-accent';
  return 'bg-danger';
}

export function rankLabel(rank: number, tied: boolean): string {
  if (tied) return 'Tied';
  if (rank === 1) return 'Top pick';
  if (rank === 2) return 'Second';
  return 'Third';
}
