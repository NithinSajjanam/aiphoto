export type Verdict = 'suitable' | 'suitable_with_improvements' | 'not_recommended';

export type FactorId =
  | 'faceVisibility'
  | 'lighting'
  | 'composition'
  | 'expression'
  | 'background'
  | 'authenticity'
  | 'imageQuality'
  | 'pose';

export interface FactorDefinition {
  id: FactorId;
  label: string;
  shortLabel: string;
  weight: number;
  description: string;
}

export interface ImageDiagnostics {
  width: number;
  height: number;
  shortSide: number;
  megapixels: number;
  brightness: number;
  contrast: number;
  sharpness: number;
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

export interface AnalysisContext {
  multiplePeople: boolean;
  subjectUnclear: boolean;
  faceObscured: boolean;
  heavyFiltering: boolean;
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
  context: AnalysisContext;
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

export interface HealthResponse {
  status: string;
  aiConfigured: boolean;
  provider: string | null;
  model: string | null;
  setupMessage: string | null;
  engineVersion: string;
  factors: FactorDefinition[];
}

export type PrecheckStatus = 'pass' | 'warn' | 'fix';

export interface PrecheckCheck {
  id: 'resolution' | 'exposure' | 'contrast' | 'detail' | 'framing';
  label: string;
  status: PrecheckStatus;
  value: string;
  headline: string;
  detail: string;
  tip: string | null;
}

export interface PrecheckResult {
  id: string;
  createdAt: string;
  image: {
    name: string;
    width: number;
    height: number;
    bytes: number;
    format: string;
    megapixels: number;
  };
  orientation: 'portrait' | 'square' | 'landscape';
  readiness: number;
  readinessLabel: string;
  summary: string;
  counts: { pass: number; warn: number; fix: number };
  checks: PrecheckCheck[];
}

export interface QuickFixPreview {
  width: number;
  height: number;
  mimeType: string;
  bytes: number;
  filename: string;
  changes: string[];
  dataBase64: string;
}
