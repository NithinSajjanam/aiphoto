import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { VERDICT_META, formatPoints, formatScore } from '../lib/format';
import type { Adjustment, PhotoAnalysis, Verdict } from '../types/analysis';

function displayAdjustmentValue(value: string | number): string {
  if (typeof value === 'number') return formatScore(value);
  return VERDICT_META[value as Verdict]?.label ?? value;
}

function adjustmentTarget(adjustment: Adjustment, analysis: PhotoAnalysis): string {
  if (adjustment.target === 'verdict') return 'Verdict';
  return analysis.breakdown.find((item) => item.id === adjustment.target)?.shortLabel ?? adjustment.target;
}

export function Insights({ analysis }: { analysis: PhotoAnalysis }) {
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1.04fr_0.96fr]">
        <section
          aria-labelledby="moves-title"
          className="break-inside-avoid rounded-[28px] border border-line bg-white p-6 shadow-[0_24px_60px_-50px_rgba(28,26,23,0.5)] sm:p-8"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Your next best moves</p>
          <h2
            id="moves-title"
            className="mt-2 font-display text-[clamp(2rem,3.4vw,2.8rem)] leading-[0.98] tracking-[-0.02em] text-ink"
          >
            Small changes, biggest lift.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            These three changes have the most weighted points available. Start with the first one.
          </p>

          <ol className="mt-6 space-y-3">
            {analysis.priorities.map((priority, index) => (
              <li key={priority.factorId} className="flex gap-4 rounded-2xl bg-paper/70 p-4">
                <span className="shrink-0 pt-0.5 font-mono text-[11px] font-medium text-accent">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">{priority.label}</h3>
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-dark">
                      up to +{formatPoints(priority.potentialPoints)} pts
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{priority.recommendation}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Potential points show where the weighted total can move most. They are not a promised new rating.
          </p>
        </section>

        <section
          aria-labelledby="balance-title"
          className="break-inside-avoid rounded-[28px] border border-line bg-white p-6 shadow-[0_24px_60px_-50px_rgba(28,26,23,0.5)] sm:p-8"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">The balance</p>
          <h2
            id="balance-title"
            className="mt-2 font-display text-[clamp(2rem,3.4vw,2.8rem)] leading-[0.98] tracking-[-0.02em] text-ink"
          >
            What works, what holds it back.
          </h2>

          <div className="mt-6 grid gap-7 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CheckCircle2 className="h-4 w-4 text-sage" />
                What works
              </h3>
              <ul className="mt-3 space-y-3">
                {analysis.strengths.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-line pt-6 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <AlertTriangle className="h-4 w-4 text-amber" />
                What holds it back
              </h3>
              {analysis.weaknesses.length > 0 ? (
                <ul className="mt-3 space-y-3">
                  {analysis.weaknesses.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  No major weakness was flagged for this photo.
                </p>
              )}
            </div>
          </div>

          <div className="mt-7 rounded-2xl bg-paper/70 p-4 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-ink-soft">A note on faces: </span>
            glasses, head coverings, hair and visible disability are never treated as defects. If something covers
            part of the face, we only explain how that limits visibility.
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="verdict-title"
          className="break-inside-avoid rounded-[28px] border border-line bg-white p-6 shadow-[0_24px_60px_-50px_rgba(28,26,23,0.5)] sm:p-8"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Why this verdict</p>
          <h2
            id="verdict-title"
            className="mt-2 font-display text-[clamp(2rem,3.4vw,2.8rem)] leading-[0.98] tracking-[-0.02em] text-ink"
          >
            The rules behind the result.
          </h2>

          <ul className="mt-5 space-y-3">
            {analysis.verdictReasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {reason}
              </li>
            ))}
          </ul>

          {analysis.adjustments.length > 0 ? (
            <div className="mt-6">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">Engine adjustments</h3>
              <ul className="mt-3 space-y-2.5">
                {analysis.adjustments.map((adjustment, index) => (
                  <li
                    key={`${adjustment.kind}-${adjustment.target}-${index}`}
                    className="rounded-2xl border border-line bg-paper/60 p-3.5 text-sm"
                  >
                    <p className="flex flex-wrap items-center gap-1.5 font-medium text-ink">
                      {adjustmentTarget(adjustment, analysis)}:
                      <span className="font-mono text-xs text-muted">
                        {displayAdjustmentValue(adjustment.from)} → {displayAdjustmentValue(adjustment.to)}
                      </span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{adjustment.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-6 rounded-2xl border border-line bg-paper/60 p-4 text-sm leading-relaxed text-ink-soft">
              No rule corrections were needed. The AI observations passed validation, and no objective score cap or
              verdict guard applied.
            </p>
          )}

          <p className="mt-5 font-mono text-[11px] leading-relaxed text-muted">
            AI suggested: {VERDICT_META[analysis.aiSuggestedVerdict].label}
            <br />
            Final verdict: {VERDICT_META[analysis.verdict].label}
          </p>
        </section>

        <section
          aria-labelledby="limits-title"
          className="break-inside-avoid rounded-[28px] border border-line bg-white p-6 shadow-[0_24px_60px_-50px_rgba(28,26,23,0.5)] sm:p-8"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Limits and fair use</p>
          <h2
            id="limits-title"
            className="mt-2 font-display text-[clamp(2rem,3.4vw,2.8rem)] leading-[0.98] tracking-[-0.02em] text-ink"
          >
            What one photo cannot tell us.
          </h2>

          {analysis.limitations.length > 0 ? (
            <ul className="mt-5 space-y-3">
              {analysis.limitations.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm leading-relaxed text-ink-soft">
              No major limitations were reported for this image.
            </p>
          )}

          {analysis.safetyFlags.length > 0 && (
            <div className="mt-5 rounded-2xl border border-amber/20 bg-amber-soft p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-amber">
                <AlertTriangle className="h-4 w-4" />
                Review before posting
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-amber">
                {analysis.safetyFlags.map((flag) => (
                  <li key={flag}>• {flag}</li>
                ))}
              </ul>
              <p className="mt-2.5 text-xs leading-relaxed text-amber/85">
                These flags ask for a human review. They are not a final policy decision, and a flag alone does not
                reject the photo.
              </p>
            </div>
          )}

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-ink p-4 text-xs leading-relaxed text-white/75">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb39f]" />
            <p>
              This report rates photographic presentation. It does not rate attractiveness, identity, age, gender,
              race, skin tone, religion or background. No face recognition is used.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
