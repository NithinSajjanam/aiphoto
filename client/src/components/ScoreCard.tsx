import type { CSSProperties } from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import { VERDICT_META, formatDate, formatScore } from '../lib/format';
import type { PhotoAnalysis } from '../types/analysis';
import { VerdictBadge } from './VerdictBadge';

interface ScoreCardProps {
  analysis: PhotoAnalysis;
  previewUrl: string | null;
  onDownload: () => void;
  onNewPhoto: () => void;
}

export function ScoreCard({ analysis, previewUrl, onDownload, onNewPhoto }: ScoreCardProps) {
  const meta = VERDICT_META[analysis.verdict];
  const clamped = Math.max(0, Math.min(10, analysis.rating));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 10);
  const ringStyle = {
    '--ring-circumference': `${circumference}px`,
    '--ring-offset': `${offset}px`,
  } as CSSProperties;

  return (
    <div key={analysis.id} className="animate-rise">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl border border-line object-cover"
            />
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-paper" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Photo report</p>
            <p className="truncate text-sm font-semibold text-ink">{analysis.image.name}</p>
          </div>
        </div>
        <VerdictBadge verdict={analysis.verdict} />
      </div>

      <div className="mt-7 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-7">
        <div
          className="relative grid h-[168px] w-[168px] shrink-0 place-items-center"
          role="img"
          aria-label={`Photo presentation score: ${formatScore(analysis.rating)} out of 10`}
        >
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="score-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e5583e" />
                <stop offset="100%" stopColor="#f2a15e" />
              </linearGradient>
            </defs>
            <circle cx="80" cy="80" r={radius} fill="none" stroke="#f0ebe4" strokeWidth="11" />
            <circle
              className="score-ring-progress"
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="url(#score-ring-gradient)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
              style={ringStyle}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="flex items-baseline text-ink">
              <span className="font-display text-[62px] leading-[0.8] tracking-[-0.03em]">
                {formatScore(analysis.rating)}
              </span>
              <span className="ml-1 font-sans text-sm font-medium text-muted">/10</span>
            </div>
            <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Photo score</span>
          </div>
        </div>

        <div className="min-w-0">
          <h2 className="max-w-[18ch] font-display text-[clamp(2.25rem,4vw,3.15rem)] leading-[0.96] tracking-[-0.025em] text-ink">
            {meta.title}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{analysis.verdictReasons[0]}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 font-mono text-[11px] text-ink-soft">
              {formatScore(analysis.weightedScore)} / 100 weighted
            </span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 font-mono text-[11px] text-ink-soft">
              8 signals
            </span>
            {analysis.needsReview && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/15 bg-danger-soft px-3 py-1.5 text-[11px] font-semibold text-danger">
                <AlertTriangle className="h-3.5 w-3.5" />
                Needs review
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="no-print mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
        <button
          type="button"
          onClick={onDownload}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent"
        >
          <Download className="h-4 w-4" />
          Save report as PDF
        </button>
        <button
          type="button"
          onClick={onNewPhoto}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold text-ink-soft transition hover:border-ink/20 hover:bg-paper hover:text-ink"
        >
          <RefreshCw className="h-4 w-4" />
          Analyze another
        </button>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        Photo presentation score. It reflects photographic choices, not your looks or identity.
      </p>

      <div className="mt-6 hidden border-t border-line pt-3 text-[11px] text-muted print:block">
        DatePe Photo Coach report · {formatDate(analysis.createdAt)} · Analyzed with {analysis.providerLabel} + scoring
        engine v{analysis.engineVersion}
      </div>
    </div>
  );
}
