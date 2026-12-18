import { FACTORS, FACTOR_BY_ID, type FactorId } from '../data/factors.js';
import type { AiObservations } from '../schemas/ai-response.schema.js';
import type {
  Adjustment,
  FactorBreakdown,
  ImageDiagnostics,
  PhotoAnalysis,
  Priority,
  Verdict,
} from '../types/analysis.js';

export const ENGINE_VERSION = '1.0.0';

export const VERDICT_RANK: Record<Verdict, number> = {
  not_recommended: 0,
  suitable_with_improvements: 1,
  suitable: 2,
};

export const VERDICT_LABELS: Record<Verdict, string> = {
  suitable: 'Suitable',
  suitable_with_improvements: 'Suitable with improvements',
  not_recommended: 'Not recommended',
};

export interface ScoringMeta {
  id: string;
  createdAt: string;
  providerLabel: string;
  imageName: string;
  imageBytes: number;
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function weightedPoints(score: number, weight: number): number {
  return (score * weight) / 10;
}

export function baseVerdict(score: number, faceVisibility: number, imageQuality: number): Verdict {
  if (score >= 75 && faceVisibility >= 6.5 && imageQuality >= 7) return 'suitable';
  if (score >= 55 && faceVisibility >= 4.5 && imageQuality >= 4) return 'suitable_with_improvements';
  return 'not_recommended';
}

function uniqueTexts(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const cleaned = item.trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

interface CappedBreakdown {
  breakdown: FactorBreakdown[];
  adjustments: Adjustment[];
}

/**
 * Apply objective rule caps after the AI observations. Caps can only lower a score,
 * never raise it, and every change is recorded in the report so the user can see why.
 */
function applyObjectiveCaps(initial: FactorBreakdown[], diagnostics: ImageDiagnostics, context: AiObservations['context']): CappedBreakdown {
  const breakdown = initial.map((item) => ({ ...item }));
  const byId = new Map(breakdown.map((item) => [item.id, item]));
  const adjustments: Adjustment[] = [];

  const cap = (id: FactorId, maximum: number, reason: string) => {
    const item = byId.get(id);
    if (!item || item.score <= maximum) return;
    const from = item.score;
    item.score = maximum;
    adjustments.push({ kind: 'score_cap', target: id, from, to: maximum, reason });
  };

  // Resolution is objective, so low-resolution uploads cannot receive a high quality score.
  if (diagnostics.shortSide < 480) {
    cap('imageQuality', 3, `The shorter side is ${diagnostics.shortSide} px (below 480 px), which limits usable detail.`);
  } else if (diagnostics.shortSide < 720) {
    cap('imageQuality', 6, `The shorter side is ${diagnostics.shortSide} px (below 720 px), which can look soft on a phone screen.`);
  }

  // Only very extreme average exposure triggers a lighting cap. Normal low-key photos are left to the AI.
  if (diagnostics.brightness < 0.06 || diagnostics.brightness > 0.97) {
    cap(
      'lighting',
      4,
      `The measured average luminance is ${diagnostics.brightness.toFixed(2)} on a 0-1 scale, an extreme exposure that usually hides detail.`,
    );
  } else if (diagnostics.brightness < 0.12 || diagnostics.brightness > 0.92) {
    cap(
      'lighting',
      6,
      `The measured average luminance is ${diagnostics.brightness.toFixed(2)} on a 0-1 scale, which suggests strong under- or over-exposure.`,
    );
  }

  if (context.subjectUnclear) {
    cap('faceVisibility', 4, 'The intended subject is unclear in the frame, so face visibility cannot be rated highly.');
  }

  return { breakdown, adjustments };
}

function baseVerdictReason(verdict: Verdict, score: number, rating: number, face: number, quality: number): string {
  if (verdict === 'suitable') {
    return `The weighted score is ${score}/100 (${rating}/10), and face visibility (${face}/10) and image quality (${quality}/10) meet the Suitable thresholds.`;
  }
  if (verdict === 'suitable_with_improvements') {
    const issues: string[] = [];
    if (score < 75) issues.push(`the weighted score is below 75/100`);
    if (face < 6.5) issues.push(`face visibility is below 6.5/10`);
    if (quality < 7) issues.push(`image quality is below 7/10`);
    return `The photo can work, but ${issues.join(' and ')}.`;
  }
  const issues: string[] = [];
  if (score < 55) issues.push(`the weighted score is below 55/100`);
  if (face < 4.5) issues.push(`face visibility is below 4.5/10`);
  if (quality < 4) issues.push(`image quality is below 4/10`);
  return `The photo is not recommended as a primary profile picture because ${issues.length > 0 ? issues.join(' and ') : 'core visibility checks failed'}.`;
}

function oneStepLower(verdict: Verdict): Verdict {
  if (verdict === 'suitable') return 'suitable_with_improvements';
  return 'not_recommended';
}

/**
 * Build the final report from validated AI observations and deterministic rules.
 * The AI never supplies the rating. Every weighted point is calculated here.
 */
export function buildPhotoAnalysis(
  observations: AiObservations,
  diagnostics: ImageDiagnostics,
  meta: ScoringMeta,
): PhotoAnalysis {
  const aiById = new Map(observations.observations.map((item) => [item.factor, item]));

  const initial: FactorBreakdown[] = FACTORS.map((factor) => {
    const observation = aiById.get(factor.id);
    if (!observation) {
      throw new Error(`Missing observation for factor: ${factor.id}`);
    }
    return {
      id: factor.id,
      label: factor.label,
      shortLabel: factor.shortLabel,
      description: factor.description,
      weight: factor.weight,
      aiScore: observation.score,
      score: observation.score,
      weightedPoints: round1(weightedPoints(observation.score, factor.weight)),
      maxPoints: factor.weight,
      evidence: observation.evidence,
      explanation: observation.explanation,
      recommendation: observation.recommendation,
    };
  });

  const { breakdown, adjustments } = applyObjectiveCaps(initial, diagnostics, observations.context);
  const factor = (id: FactorId): FactorBreakdown => {
    const item = breakdown.find((entry) => entry.id === id);
    if (!item) throw new Error(`Missing factor in breakdown: ${id}`);
    return item;
  };

  const weightedScore = round1(
    breakdown.reduce((sum, item) => sum + weightedPoints(item.score, item.weight), 0),
  );
  const rating = Math.round((weightedScore / 10) * 10) / 10;

  const faceScore = factor('faceVisibility').score;
  const qualityScore = factor('imageQuality').score;
  const authenticityScore = factor('authenticity').score;
  const base = baseVerdict(weightedScore, faceScore, qualityScore);

  let verdict: Verdict = base;
  const verdictReasons: string[] = [baseVerdictReason(base, weightedScore, rating, faceScore, qualityScore)];

  const applyGuard = (next: Verdict, reason: string) => {
    if (VERDICT_RANK[next] > VERDICT_RANK[verdict]) return;
    if (VERDICT_RANK[next] === VERDICT_RANK[verdict]) {
      verdictReasons.push(reason);
      return;
    }
    const from = verdict;
    verdict = next;
    adjustments.push({ kind: 'verdict_guard', target: 'verdict', from, to: next, reason });
    verdictReasons.push(reason);
  };

  if (observations.context.subjectUnclear) {
    applyGuard('not_recommended', 'The main subject is unclear, so the photo should not be used as a primary profile picture.');
  }
  if (observations.context.multiplePeople) {
    applyGuard(
      'suitable_with_improvements',
      'More than one person is visible. A solo photo usually makes the intended subject clearer for a primary profile picture.',
    );
  }
  if (observations.context.faceObscured && faceScore < 6) {
    applyGuard(
      'suitable_with_improvements',
      `Part of the face is obscured and face visibility scored ${faceScore}/10, so the photo cannot be rated Suitable as it stands.`,
    );
  }
  if (observations.context.heavyFiltering) {
    if (authenticityScore < 4) {
      applyGuard(
        'not_recommended',
        `Heavy filtering or retouching is likely, and natural presentation scored ${authenticityScore}/10. A more natural photo is advised.`,
      );
    } else {
      applyGuard(
        'suitable_with_improvements',
        'Strong filtering or retouching appears likely. A more natural photo would reduce uncertainty about presentation.',
      );
    }
  }

  // Respect the model's holistic concern, but only by one step. Rules and thresholds still set the base.
  if (VERDICT_RANK[observations.suggestedVerdict] < VERDICT_RANK[verdict]) {
    const from = verdict;
    const next = oneStepLower(verdict);
    if (VERDICT_RANK[next] < VERDICT_RANK[verdict]) {
      verdict = next;
      adjustments.push({
        kind: 'verdict_guard',
        target: 'verdict',
        from,
        to: next,
        reason: 'The vision model suggested a lower verdict, so the engine applied a one-step guard.',
      });
      verdictReasons.push('The vision model raised a holistic concern, so the verdict was lowered by one step as a guard.');
    }
  }

  const sortedByScore = [...breakdown].sort((a, b) => b.score - a.score || b.weight - a.weight);
  const weakest = [...breakdown].sort((a, b) => a.score - b.score || b.weight - a.weight);

  const strengths = uniqueTexts(
    observations.strengths.length > 0
      ? observations.strengths
      : sortedByScore.slice(0, 2).map((item) => `${item.label}: ${item.evidence}`),
  );
  const weaknesses = uniqueTexts(
    observations.weaknesses.length > 0
      ? observations.weaknesses
      : weakest.slice(0, 2).map((item) => `${item.label} scored ${item.score}/10. ${item.recommendation}`),
  );

  const priorities: Priority[] = breakdown
    .map((item) => ({
      factorId: item.id,
      label: item.label,
      currentScore: item.score,
      potentialPoints: round1(weightedPoints(10 - item.score, item.weight)),
      recommendation: item.recommendation,
    }))
    .sort((a, b) => b.potentialPoints - a.potentialPoints)
    .slice(0, 3);

  const limitations: string[] = [];
  const addLimitation = (text: string) => limitations.push(text);
  observations.limitations.forEach(addLimitation);

  if (observations.context.multiplePeople) {
    addLimitation('More than one person is visible. The report assesses the photograph as a whole, not who the people are.');
  }
  if (observations.context.subjectUnclear) {
    addLimitation('It is not clear which person the photo is meant to feature. A solo photo removes this ambiguity.');
  }
  if (observations.context.faceObscured) {
    addLimitation('Part of the face is obscured. The face-visibility score reflects only what can be seen.');
  }
  if (observations.context.heavyFiltering) {
    addLimitation('Strong filtering or retouching appears likely. This creates uncertainty about natural presentation; it does not prove the photo is old or fake.');
  }
  if (diagnostics.shortSide < 720) {
    addLimitation(
      `The processed image is ${diagnostics.width} x ${diagnostics.height} px. The shorter side is below 720 px, so fine detail may look soft on a small screen.`,
    );
  }
  if (diagnostics.brightness < 0.12) {
    addLimitation(`The server measured a dark average exposure (luminance ${diagnostics.brightness.toFixed(2)} on a 0-1 scale).`);
  } else if (diagnostics.brightness > 0.92) {
    addLimitation(`The server measured a very bright average exposure (luminance ${diagnostics.brightness.toFixed(2)} on a 0-1 scale).`);
  }

  return {
    id: meta.id,
    createdAt: meta.createdAt,
    image: {
      name: meta.imageName,
      width: diagnostics.width,
      height: diagnostics.height,
      bytes: meta.imageBytes,
      mimeType: 'image/jpeg',
    },
    diagnostics,
    rating,
    weightedScore,
    verdict,
    aiSuggestedVerdict: observations.suggestedVerdict,
    verdictReasons: uniqueTexts(verdictReasons),
    breakdown,
    strengths,
    weaknesses,
    priorities,
    limitations: uniqueTexts(limitations),
    safetyFlags: uniqueTexts(observations.safetyFlags),
    needsReview: observations.safetyFlags.length > 0,
    context: observations.context,
    adjustments,
    engineVersion: ENGINE_VERSION,
    providerLabel: meta.providerLabel,
  };
}

export function factorLabel(id: FactorId): string {
  return FACTOR_BY_ID[id].label;
}
