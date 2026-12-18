import type {
  ComparisonSummary,
  KeyDifference,
  PhotoAnalysis,
  RankingEntry,
} from '../types/analysis.js';
import { round1 } from './scoring.service.js';

export interface RankingInput {
  originalIndex: number;
  analysis: PhotoAnalysis;
}

function topPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}`;
}

function tieKey(analysis: PhotoAnalysis): string {
  const face = analysis.breakdown.find((item) => item.id === 'faceVisibility')?.score ?? 0;
  const quality = analysis.breakdown.find((item) => item.id === 'imageQuality')?.score ?? 0;
  return [analysis.rating, analysis.weightedScore, face, quality].join('|');
}

/**
 * Photos are analyzed independently. This function only sorts the finished reports.
 * It never compares faces or tries to confirm that the same person appears in each photo.
 */
export function rankAnalyses(inputs: RankingInput[]): { ranking: RankingEntry[]; summary: ComparisonSummary | null } {
  if (inputs.length === 0) {
    return { ranking: [], summary: null };
  }

  const faceScore = (analysis: PhotoAnalysis) =>
    analysis.breakdown.find((item) => item.id === 'faceVisibility')?.score ?? 0;
  const qualityScore = (analysis: PhotoAnalysis) =>
    analysis.breakdown.find((item) => item.id === 'imageQuality')?.score ?? 0;

  const sorted = [...inputs].sort((a, b) => {
    return (
      b.analysis.rating - a.analysis.rating ||
      b.analysis.weightedScore - a.analysis.weightedScore ||
      faceScore(b.analysis) - faceScore(a.analysis) ||
      qualityScore(b.analysis) - qualityScore(a.analysis) ||
      a.originalIndex - b.originalIndex
    );
  });

  const ranking: RankingEntry[] = sorted.map((item, index) => {
    const key = tieKey(item.analysis);
    const tied = sorted.some((other) => other.originalIndex !== item.originalIndex && tieKey(other.analysis) === key);
    return {
      rank: index + 1,
      tied,
      originalIndex: item.originalIndex,
      analysis: item.analysis,
    };
  });

  const best = ranking[0];
  const worst = ranking[ranking.length - 1];
  if (!best || !worst) {
    return { ranking, summary: null };
  }

  const photoName = (originalIndex: number) => `Photo ${originalIndex + 1}`;

  if (ranking.length === 1) {
    return {
      ranking,
      summary: {
        headline: `Only ${photoName(best.originalIndex)} produced a valid analysis.`,
        detail: 'Fix the failed upload and run the comparison again to see a full ranking.',
        bestOriginalIndex: best.originalIndex,
        bestPhotoId: best.analysis.id,
        gapPoints: 0,
        gapRating: 0,
        tiedAtTop: false,
        comparedCount: 1,
        keyDifferences: [],
      },
    };
  }

  const topKey = tieKey(best.analysis);
  const topTiedEntries = ranking.filter((entry) => tieKey(entry.analysis) === topKey);
  const tiedAtTop = topTiedEntries.length > 1;
  const gapPoints = round1(best.analysis.weightedScore - worst.analysis.weightedScore);
  const gapRating = round1(best.analysis.rating - worst.analysis.rating);

  const keyDifferences: KeyDifference[] = best.analysis.breakdown
    .map((factor) => {
      const other = worst.analysis.breakdown.find((item) => item.id === factor.id);
      const delta = round1(factor.weightedPoints - (other?.weightedPoints ?? 0));
      return {
        factorId: factor.id,
        label: factor.shortLabel,
        deltaPoints: delta,
        betterOriginalIndex: best.originalIndex,
      };
    })
    .filter((item) => item.deltaPoints > 0.05)
    .sort((a, b) => b.deltaPoints - a.deltaPoints)
    .slice(0, 3);

  let headline: string;
  let detail: string;

  if (tiedAtTop) {
    const names = topTiedEntries.map((entry) => photoName(entry.originalIndex));
    const nameList = names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    headline = `${nameList} tie for your strongest primary profile photo.`;
    detail = `They share the same rating (${topPercent(best.analysis.rating)}/10), weighted score and core visibility checks. Choose the one that feels most like you.`;
  } else if (ranking.length === 2 && topKey === tieKey(worst.analysis)) {
    headline = 'The two valid photos tie.';
    detail = `Both score ${topPercent(best.analysis.rating)}/10. Choose the one that feels most like you.`;
  } else {
    headline = `${photoName(best.originalIndex)} is your strongest primary profile photo.`;
    const differenceText =
      keyDifferences.length > 0
        ? ` The biggest score gaps are ${keyDifferences
            .slice(0, 2)
            .map((item) => `${item.label.toLowerCase()} (+${item.deltaPoints.toFixed(1)} pts)`)
            .join(' and ')}.`
        : '';
    detail = `It scores ${topPercent(best.analysis.rating)}/10, ${gapRating.toFixed(1)} rating points above ${photoName(
      worst.originalIndex,
    )} (${topPercent(worst.analysis.rating)}/10).${differenceText}`;
  }

  return {
    ranking,
    summary: {
      headline,
      detail,
      bestOriginalIndex: best.originalIndex,
      bestPhotoId: best.analysis.id,
      gapPoints,
      gapRating,
      tiedAtTop,
      comparedCount: ranking.length,
      keyDifferences,
    },
  };
}
