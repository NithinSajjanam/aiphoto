import type { FactorId } from '../data/factors.js';

export type Verdict = 'suitable' | 'suitable_with_improvements' | 'not_recommended';

export interface ImageDiagnostics {
  width: number;
  height: number;
  shortSide: number;
  megapixels: number;
  brightness: number;
  contrast: number;
  sharpness: number;
}

export interface PreparedImage {
  buffer: Buffer;
  mimeType: 'image/jpeg';
  name: string;
  info: {
    width: number;
    height: number;
    bytes: number;
    originalBytes: number;
    originalWidth: number;
    originalHeight: number;
    originalFormat: string;
  };
  diagnostics: ImageDiagnostics;
}

export interface FactorBreakdown {
  id: FactorId;
  label: string;
  shortLabel: string;
  description: string;
  weight: number;
  aiScore: number;
  score: number;
  weightedPoints: number;
  maxPoints: number;
  evidence: string;
  explanation: string;
  recommendation: string;
}

export interface Adjustment {
  kind: 'score_cap' | 'verdict_guard';
  target: FactorId | 'verdict';
  from: string | number;
  to: string | number;
  reason: string;
}

export interface Priority {
  factorId: FactorId;
  label: string;
  currentScore: number;
  potentialPoints: number;
  recommendation: string;
}

export interface PhotoAnalysis {
  id: string;
  createdAt: string;
  image: {
    name: string;
    width: number;
    height: number;
    bytes: number;
    mimeType: string;
  };
  diagnostics: ImageDiagnostics;
  rating: number;
  weightedScore: number;
  verdict: Verdict;
  aiSuggestedVerdict: Verdict;
  verdictReasons: string[];
  breakdown: FactorBreakdown[];
  strengths: string[];
  weaknesses: string[];
  priorities: Priority[];
  limitations: string[];
  safetyFlags: string[];
  needsReview: boolean;
  context: {
    multiplePeople: boolean;
    subjectUnclear: boolean;
    faceObscured: boolean;
    heavyFiltering: boolean;
  };
  adjustments: Adjustment[];
  engineVersion: string;
  providerLabel: string;
}

export interface BatchItemSuccess {
  index: number;
  ok: true;
  analysis: PhotoAnalysis;
}

export interface BatchItemFailure {
  index: number;
  ok: false;
  error: { code: string; message: string };
}

export type BatchItem = BatchItemSuccess | BatchItemFailure;

export interface RankingEntry {
  rank: number;
  tied: boolean;
  originalIndex: number;
  analysis: PhotoAnalysis;
}

export interface KeyDifference {
  factorId: FactorId;
  label: string;
  deltaPoints: number;
  betterOriginalIndex: number;
}

export interface ComparisonSummary {
  headline: string;
  detail: string;
  bestOriginalIndex: number;
  bestPhotoId: string;
  gapPoints: number;
  gapRating: number;
  tiedAtTop: boolean;
  comparedCount: number;
  keyDifferences: KeyDifference[];
}

export interface BatchResult {
  items: BatchItem[];
  ranking: RankingEntry[];
  summary: ComparisonSummary | null;
}
