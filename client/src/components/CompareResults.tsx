import { AlertTriangle, Download, RefreshCw, Trophy } from 'lucide-react';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { VERDICT_META, formatDate, formatPoints, formatScore, rankLabel } from '../lib/format';
import type { BatchResult, PhotoAnalysis, RankingEntry } from '../types/analysis';
import { VerdictBadge } from './VerdictBadge';

interface CompareResultsProps {
  result: BatchResult;
  files: Array<File | null>;
  onRetry: () => void;
  onDownload: () => void;
}

interface RankedCardProps {
  entry: RankingEntry;
  file: File | null;
}

function RankedCard({ entry, file }: RankedCardProps) {
  const previewUrl = useObjectUrl(file);
  const { analysis } = entry;
  const meta = VERDICT_META[analysis.verdict];
  const priority = analysis.priorities[0];

  return (
    <article className="break-inside-avoid overflow-hidden rounded-[26px] border border-line bg-white shadow-[0_24px_60px_-48px_rgba(28,26,23,0.5)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#eee9e1]">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={`Photo ${entry.originalIndex + 1}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-sm text-muted">Photo preview unavailable</div>
        )}
        <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white font-display text-[21px] leading-none text-ink shadow-md">
          {entry.rank}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur">
          {rankLabel(entry.rank, entry.tied)}
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              Photo {entry.originalIndex + 1}
            </p>
            <h4 className="mt-1 text-sm font-semibold leading-snug text-ink">{meta.title}</h4>
          </div>
          <p className="shrink-0 font-display text-[40px] leading-none tracking-[-0.02em] text-ink">
            {formatScore(analysis.rating)}
            <span className="text-base text-muted">/10</span>
          </p>
        </div>

        <div className="mt-3">
          <VerdictBadge verdict={analysis.verdict} size="sm" />
        </div>

        <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Strongest signal</p>
            <p className="mt-1 leading-relaxed text-ink-soft">{analysis.strengths[0]}</p>
          </div>
          {priority && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Best next step</p>
              <p className="mt-1 leading-relaxed text-ink-soft">
                <span className="font-medium text-ink">{priority.label}:</span> {priority.recommendation}{' '}
                <span className="whitespace-nowrap text-xs font-medium text-accent-dark">
                  (up to +{formatPoints(priority.potentialPoints)} pts)
                </span>
              </p>
            </div>
          )}
        </div>

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          {formatScore(analysis.weightedScore)} / 100 weighted
        </p>
      </div>
    </article>
  );
}

function factorScore(analysis: PhotoAnalysis, factorId: string): number {
  return analysis.breakdown.find((item) => item.id === factorId)?.score ?? 0;
}

export function CompareResults({ result, files, onRetry, onDownload }: CompareResultsProps) {
  const { ranking, summary, items } = result;
  const top = ranking[0];
  if (!top || !summary) return null;

  const failedItems = items.filter((item) => !item.ok);
  const firstAnalysis = top.analysis;

  return (
    <div className="mt-10 border-t border-line pt-8 print:mt-0 print:border-0 print:pt-0">
      <div className="hidden pb-5 print:block">
        <p className="font-display text-3xl text-ink">DatePe Photo Coach · Three-photo comparison</p>
        <p className="mt-1 text-xs text-muted">
          {formatDate(firstAnalysis.createdAt)} · Analyzed with {firstAnalysis.providerLabel} + scoring engine v
          {firstAnalysis.engineVersion}
        </p>
      </div>

      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Your photo ranking</p>
          <h3 className="mt-2 font-display text-[clamp(2.2rem,4vw,3.25rem)] leading-[0.96] tracking-[-0.025em] text-ink">
            The order, explained.
          </h3>
        </div>
        <button
          type="button"
          onClick={onDownload}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-ink/20 hover:bg-paper hover:text-ink"
        >
          <Download className="h-3.5 w-3.5" />
          Save comparison as PDF
        </button>
      </div>

      {failedItems.length > 0 && (
        <div className="mt-6 rounded-[22px] border border-amber/20 bg-amber-soft p-4 text-sm text-amber">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            {failedItems.length === 1 ? 'One photo could not be included.' : 'Some photos could not be included.'}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
            {failedItems.map((item) => (
              <li key={item.index}>
                Photo {item.index + 1}: {!item.ok ? item.error.message : ''}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onRetry}
            className="no-print mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber/25 bg-white/70 px-3.5 py-2 text-xs font-semibold text-amber transition hover:bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Run the comparison again
          </button>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-[0_30px_70px_-42px_rgba(28,26,23,0.85)] sm:p-8">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
              <Trophy className="h-4 w-4 text-[#ffb39f]" />
              Best primary photo
            </p>
            <h3 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.2rem)] leading-[0.98] tracking-[-0.02em] text-white">
              {summary.headline}
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-white/70">{summary.detail}</p>

            {summary.keyDifferences.length > 0 && !summary.tiedAtTop && (
              <div className="mt-5 flex flex-wrap gap-2">
                {summary.keyDifferences.map((difference) => (
                  <span
                    key={difference.factorId}
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/75"
                  >
                    {difference.label}{' '}
                    <strong className="font-semibold text-white">+{difference.deltaPoints.toFixed(1)} pts</strong>
                  </span>
                ))}
              </div>
            )}
            {summary.keyDifferences.length > 0 && !summary.tiedAtTop && (
              <p className="mt-2 text-[11px] text-white/45">Main weighted gaps between the top photo and the lowest valid photo.</p>
            )}
          </div>

          <div className="shrink-0 rounded-[24px] border border-white/10 bg-white/5 px-6 py-5 lg:min-w-[178px] lg:text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">Top score</p>
            <p className="mt-1 font-display text-[64px] leading-none tracking-[-0.02em] text-white">
              {formatScore(top.analysis.rating)}
              <span className="text-2xl text-white/45">/10</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-white/55">
              {top.tied
                ? 'Shared top score'
                : summary.gapPoints > 0
                  ? `${summary.gapPoints.toFixed(1)} weighted pts ahead of last place`
                  : 'Best of this set'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {ranking.map((entry) => (
          <RankedCard key={entry.analysis.id} entry={entry} file={files[entry.originalIndex] ?? null} />
        ))}
      </div>

      <section
        aria-labelledby="compare-table-title"
        className="break-inside-avoid mt-8 rounded-[28px] border border-line bg-white p-5 shadow-[0_24px_60px_-50px_rgba(28,26,23,0.5)] sm:p-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Signal by signal</p>
            <h3
              id="compare-table-title"
              className="mt-1.5 font-display text-[clamp(1.9rem,3.2vw,2.7rem)] leading-none tracking-[-0.02em] text-ink"
            >
              Where one photo pulls ahead.
            </h3>
          </div>
          <p className="text-xs text-muted">Scores out of 10 · highest in each row is highlighted</p>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="py-3 pr-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Signal</th>
                {ranking.map((entry) => (
                  <th key={entry.analysis.id} className="px-3 py-3 text-center">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      Photo {entry.originalIndex + 1}
                    </span>
                    <span className="mt-0.5 block font-display text-[26px] leading-none text-ink">
                      {formatScore(entry.analysis.rating)}
                      <span className="font-sans text-xs text-muted">/10</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {firstAnalysis.breakdown.map((factor) => {
                const maxScore = Math.max(...ranking.map((entry) => factorScore(entry.analysis, factor.id)));
                return (
                  <tr key={factor.id} className="border-b border-line/70 last:border-0">
                    <th scope="row" className="py-3 pr-4 font-medium">
                      <span className="block text-ink">{factor.shortLabel}</span>
                      <span className="mt-0.5 block text-[11px] font-normal text-muted">Weight {factor.weight}%</span>
                    </th>
                    {ranking.map((entry) => {
                      const score = factorScore(entry.analysis, factor.id);
                      const isHighest = score === maxScore && maxScore > 0;
                      return (
                        <td key={entry.analysis.id} className="px-3 py-3 text-center">
                          <span
                            className={`inline-flex min-w-[54px] items-center justify-center rounded-full px-2.5 py-1 font-mono text-xs ${
                              isHighest ? 'bg-accent-soft font-semibold text-accent-dark' : 'text-ink-soft'
                            }`}
                          >
                            {formatScore(score)}/10
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          A high score in one row does not decide the ranking alone. Each score is multiplied by its weight before the
          totals are compared. If totals match, face visibility and image quality break the tie.
        </p>
      </section>
    </div>
  );
}
