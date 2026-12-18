import { FACTOR_IDS, type FactorId } from '../data/factors.js';
import type { AiObservations } from '../schemas/ai-response.schema.js';
import { buildPhotoAnalysis, type ScoringMeta } from '../services/scoring.service.js';
import type { ImageDiagnostics, PhotoAnalysis } from '../types/analysis.js';

export const BASE_SCORES: Record<FactorId, number> = {
  faceVisibility: 9,
  lighting: 8,
  composition: 8,
  expression: 8,
  background: 8,
  authenticity: 8,
  imageQuality: 8,
  pose: 7,
};

export const BASE_DIAGNOSTICS: ImageDiagnostics = {
  width: 1000,
  height: 1200,
  shortSide: 1000,
  megapixels: 1.2,
  brightness: 0.5,
  contrast: 0.22,
  sharpness: 120,
};

export interface AiExtras {
  context?: Partial<AiObservations['context']>;
  strengths?: string[];
  weaknesses?: string[];
  limitations?: string[];
  safetyFlags?: string[];
  suggestedVerdict?: AiObservations['suggestedVerdict'];
}

export function makeAi(
  scoreOverrides: Partial<Record<FactorId, number>> = {},
  extras: AiExtras = {},
): AiObservations {
  return {
    observations: FACTOR_IDS.map((factor) => ({
      factor,
      score: scoreOverrides[factor] ?? BASE_SCORES[factor],
      evidence: `Visible evidence for ${factor}.`,
      explanation: `Clear explanation for ${factor}.`,
      recommendation: `Practical recommendation for ${factor}.`,
    })),
    context: {
      multiplePeople: false,
      subjectUnclear: false,
      faceObscured: false,
      heavyFiltering: false,
      ...extras.context,
    },
    strengths: extras.strengths ?? ['Clear face and even light.'],
    weaknesses: extras.weaknesses ?? ['The background is a little busy.'],
    limitations: extras.limitations ?? [],
    safetyFlags: extras.safetyFlags ?? [],
    suggestedVerdict: extras.suggestedVerdict ?? 'suitable',
  };
}

export function makeMeta(overrides: Partial<ScoringMeta> = {}): ScoringMeta {
  return {
    id: 'analysis-1',
    createdAt: '2026-01-01T00:00:00.000Z',
    providerLabel: 'Test Provider · test-model',
    imageName: 'photo.jpg',
    imageBytes: 123_456,
    ...overrides,
  };
}

export function makeAnalysis(
  scoreOverrides: Partial<Record<FactorId, number>> = {},
  extras: AiExtras = {},
  meta: Partial<ScoringMeta> = {},
  diagnostics: Partial<ImageDiagnostics> = {},
): PhotoAnalysis {
  return buildPhotoAnalysis(
    makeAi(scoreOverrides, extras),
    { ...BASE_DIAGNOSTICS, ...diagnostics },
    makeMeta(meta),
  );
}

export interface FakeProviderController {
  calls: number;
  prompts: string[];
  provider: {
    id: 'gemini';
    label: string;
    model: string;
    generateJson: (request: { userPrompt: string }) => Promise<string>;
  };
}

export function makeFakeProvider(
  responder: (call: number, userPrompt: string) => Promise<string> | string,
): FakeProviderController {
  const controller: FakeProviderController = {
    calls: 0,
    prompts: [],
    provider: {
      id: 'gemini',
      label: 'Test Provider',
      model: 'test-model',
      async generateJson(request: { userPrompt: string }) {
        const call = controller.calls;
        controller.calls += 1;
        controller.prompts.push(request.userPrompt);
        return responder(call, request.userPrompt);
      },
    },
  };
  return controller;
}
