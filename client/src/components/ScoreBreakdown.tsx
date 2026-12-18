import { Lightbulb, SlidersHorizontal } from 'lucide-react';
import { formatScore, scoreBarClass } from '../lib/format';
import type { PhotoAnalysis } from '../types/analysis';

export function ScoreBreakdown({ analysis }: { analysis: PhotoAnalysis }) {
  return (
    <section aria-labelledby="breakdown-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Score breakdown</p>
          <h2
            id="breakdown-title"
            className="mt-2 font-display text-[clamp(2.2rem,4vw,3.25rem)] leading-[0.96] tracking-[-0.025em] text-ink"
          >
            Where the points come from.
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-ink-soft">
          Each signal is scored from 0 to 10, then weighted. The engine multiplies each score by its weight and divides
          by 10.
        </p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {analysis.breakdown.map((item, index) => {
          const adjusted = item.score !== item.aiScore;
          return (
            <article
              key={item.id}
              className="break-inside-avoid animate-rise rounded-[24px] border border-line bg-white p-5 shadow-[0_20px_50px_-42px_rgba(28,26,23,0.45)] sm:p-6"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-[17px] font-semibold leading-snug text-ink">{item.label}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {item.weight}% weight · {formatScore(item.weightedPoints)} of {item.maxPoints} pts
                  </p>
                </div>
                <div className="shrink-0 text-right leading-none">
                  <span className="font-display text-[34px] tracking-[-0.02em] text-ink">{formatScore(item.score)}</span>
                  <span className="ml-0.5 text-xs text-muted">/10</span>
                </div>
              </div>

              <div
                className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#f0ebe4]"
                role="progressbar"
                aria-label={`${item.label} score`}
                aria-valuemin={0}
                aria-valuemax={10}
                aria-valuenow={item.score}
              >
                <div
                  className={`score-bar h-full rounded-full ${scoreBarClass(item.score)}`}
                  style={{ width: `${Math.max(0, Math.min(10, item.score)) * 10}%` }}
                />
              </div>

              {adjusted && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber/15 bg-amber-soft px-3 py-2.5 text-xs leading-relaxed text-amber">
                  <SlidersHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Rule cap applied: AI score {formatScore(item.aiScore)} → {formatScore(item.score)}.
                  </span>
                </div>
              )}

              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">What we see</dt>
                  <dd className="mt-1 leading-relaxed text-ink-soft">{item.evidence}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                    Why it scored {formatScore(item.score)}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink-soft">{item.explanation}</dd>
                </div>
                <div className="rounded-2xl bg-paper/75 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-dark">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Try this
                  </dt>
                  <dd className="mt-1.5 leading-relaxed text-ink-soft">{item.recommendation}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
