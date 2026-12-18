import { describe, expect, it } from 'vitest';
import { FACTORS, FACTOR_IDS, TOTAL_WEIGHT } from '../data/factors.js';
import { buildPhotoAnalysis } from '../services/scoring.service.js';
import { BASE_DIAGNOSTICS, makeAi, makeAnalysis, makeMeta } from './helpers.js';

describe('scoring weights', () => {
  it('defines eight factors whose weights total 100', async () => {
    expect(FACTORS).toHaveLength(8);
    expect(TOTAL_WEIGHT).toBe(100);
    expect(FACTOR_IDS).toEqual([
      'faceVisibility',
      'lighting',
      'composition',
      'expression',
      'background',
      'authenticity',
      'imageQuality',
      'pose',
    ]);
  });
});

describe('buildPhotoAnalysis: weighted scoring', () => {
  it('calculates weighted points and the rating out of 10', async () => {
    const analysis = makeAnalysis({
      faceVisibility: 10,
      lighting: 7,
      composition: 9,
      expression: 6,
      background: 8,
      authenticity: 7,
      imageQuality: 9,
      pose: 5,
    });

    // 20 + 10.5 + 13.5 + 9 + 8 + 7 + 9 + 2.5 = 79.5
    expect(analysis.weightedScore).toBe(79.5);
    expect(analysis.rating).toBe(8);
    expect(analysis.rating).toBeCloseTo(analysis.weightedScore / 10, 1);
    expect(analysis.verdict).toBe('suitable');
    expect(analysis.adjustments).toEqual([]);
  });

  it('uses the default fixture score of 81.5 / 8.2', async () => {
    const analysis = makeAnalysis();
    expect(analysis.weightedScore).toBe(81.5);
    expect(analysis.rating).toBe(8.2);
    expect(analysis.verdict).toBe('suitable');
  });

  it('never lets factor points exceed their weight', async () => {
    const analysis = makeAnalysis({
      faceVisibility: 10,
      lighting: 10,
      composition: 10,
      expression: 10,
      background: 10,
      authenticity: 10,
      imageQuality: 10,
      pose: 10,
    });
    expect(analysis.weightedScore).toBe(100);
    expect(analysis.rating).toBe(10);
    for (const item of analysis.breakdown) {
      expect(item.weightedPoints).toBeLessThanOrEqual(item.weight);
    }
  });

  it('marks the top three improvement opportunities by potential points', async () => {
    const analysis = makeAnalysis();
    expect(analysis.priorities).toHaveLength(3);
    expect(analysis.priorities[0]?.factorId).toBe('lighting');
    expect(analysis.priorities[0]?.potentialPoints).toBe(3);
    expect(analysis.priorities.map((item) => item.factorId)).toEqual(['lighting', 'composition', 'expression']);
  });

  it('derives strengths and weaknesses when the AI returns empty lists', async () => {
    const analysis = makeAnalysis({}, { strengths: [], weaknesses: [] });
    expect(analysis.strengths.length).toBeGreaterThan(0);
    expect(analysis.weaknesses.length).toBeGreaterThan(0);
    expect(analysis.strengths[0]).toContain('Face visibility');
    expect(analysis.weaknesses[0]).toContain('scored');
  });
});

describe('buildPhotoAnalysis: objective score caps', () => {
  it('caps image quality at 3 for a short side below 480 px and records the change', async () => {
    const analysis = makeAnalysis({}, {}, {}, { width: 400, height: 800, shortSide: 400 });
    const quality = analysis.breakdown.find((item) => item.id === 'imageQuality');

    expect(quality?.aiScore).toBe(8);
    expect(quality?.score).toBe(3);
    expect(analysis.weightedScore).toBe(76.5);
    expect(analysis.rating).toBe(7.7);
    // The score is high, but an image this small is not recommended as a primary photo.
    expect(analysis.verdict).toBe('not_recommended');
    expect(analysis.adjustments).toContainEqual(
      expect.objectContaining({ kind: 'score_cap', target: 'imageQuality', from: 8, to: 3 }),
    );
    expect(analysis.limitations.some((item) => item.includes('400 x 800 px'))).toBe(true);
  });

  it('caps image quality at 6 for a short side between 480 and 719 px', async () => {
    const analysis = makeAnalysis({}, {}, {}, { width: 600, height: 900, shortSide: 600 });
    const quality = analysis.breakdown.find((item) => item.id === 'imageQuality');
    expect(quality?.score).toBe(6);
    expect(quality?.aiScore).toBe(8);
    expect(analysis.verdict).toBe('suitable_with_improvements');
    expect(analysis.verdictReasons[0]).toContain('image quality is below 7/10');
  });

  it('does not cap an image with a short side of 720 px or more', async () => {
    const analysis = makeAnalysis({}, {}, {}, { width: 720, height: 900, shortSide: 720 });
    expect(analysis.breakdown.find((item) => item.id === 'imageQuality')?.score).toBe(8);
    expect(analysis.adjustments).toEqual([]);
  });

  it('caps lighting only for extreme average exposure', async () => {
    const normalLowKey = makeAnalysis({}, {}, {}, { brightness: 0.14 });
    expect(normalLowKey.breakdown.find((item) => item.id === 'lighting')?.score).toBe(8);

    const tooDark = makeAnalysis({}, {}, {}, { brightness: 0.05 });
    expect(tooDark.breakdown.find((item) => item.id === 'lighting')?.score).toBe(4);
    expect(tooDark.adjustments.some((item) => item.kind === 'score_cap' && item.target === 'lighting')).toBe(true);
  });
});

describe('buildPhotoAnalysis: verdict rules', () => {
  it('returns not recommended when the score is below 55', async () => {
    const analysis = makeAnalysis(
      { faceVisibility: 5, lighting: 3, composition: 4, expression: 4, background: 4, authenticity: 5, imageQuality: 4, pose: 4 },
      { suggestedVerdict: 'not_recommended' },
    );
    expect(analysis.weightedScore).toBeLessThan(55);
    expect(analysis.verdict).toBe('not_recommended');
  });

  it('downgrades a group photo to suitable with improvements even when the score is high', async () => {
    const analysis = makeAnalysis({}, { context: { multiplePeople: true } });
    expect(analysis.weightedScore).toBe(81.5);
    expect(analysis.verdict).toBe('suitable_with_improvements');
    expect(analysis.adjustments).toContainEqual(
      expect.objectContaining({ kind: 'verdict_guard', target: 'verdict', from: 'suitable', to: 'suitable_with_improvements' }),
    );
    expect(analysis.limitations.some((item) => item.includes('More than one person'))).toBe(true);
  });

  it('caps face visibility and rejects an ambiguous group photo', async () => {
    const analysis = makeAnalysis({}, { context: { multiplePeople: true, subjectUnclear: true } });
    expect(analysis.breakdown.find((item) => item.id === 'faceVisibility')?.score).toBe(4);
    expect(analysis.verdict).toBe('not_recommended');
    expect(analysis.verdictReasons.some((reason) => reason.includes('main subject is unclear'))).toBe(true);
  });

  it('downgrades likely heavy filtering when natural presentation is weak', async () => {
    const analysis = makeAnalysis({ authenticity: 3 }, { context: { heavyFiltering: true }, suggestedVerdict: 'suitable_with_improvements' });
    expect(analysis.verdict).toBe('not_recommended');
    expect(analysis.adjustments.some((item) => item.target === 'verdict')).toBe(true);
  });

  it('applies a one-step guard when the model suggests a lower verdict', async () => {
    const analysis = makeAnalysis({}, { suggestedVerdict: 'not_recommended' });
    expect(analysis.verdict).toBe('suitable_with_improvements');
    expect(analysis.adjustments).toContainEqual(
      expect.objectContaining({ kind: 'verdict_guard', target: 'verdict', from: 'suitable', to: 'suitable_with_improvements' }),
    );
  });

  it('combines a context guard and the AI guard without exceeding two steps', async () => {
    const analysis = makeAnalysis(
      { faceVisibility: 8, imageQuality: 7 },
      { context: { multiplePeople: true }, suggestedVerdict: 'not_recommended' },
    );
    expect(analysis.verdict).toBe('not_recommended');
  });

  it('flags safety concerns for review without inventing a policy decision', async () => {
    const analysis = makeAnalysis({}, { safetyFlags: ['Visible contact details in the background.'], suggestedVerdict: 'suitable_with_improvements' });
    expect(analysis.needsReview).toBe(true);
    expect(analysis.safetyFlags).toEqual(['Visible contact details in the background.']);
    // The one-step AI guard applies, but the safety flag alone does not force a rejection.
    expect(analysis.verdict).toBe('suitable_with_improvements');
  });
});

describe('buildPhotoAnalysis: report metadata', () => {
  it('includes the image facts, provider label and engine version', async () => {
    const analysis = buildPhotoAnalysis(makeAi(), BASE_DIAGNOSTICS, makeMeta({ imageName: 'profile.png', imageBytes: 4321 }));
    expect(analysis.image).toEqual({ name: 'profile.png', width: 1000, height: 1200, bytes: 4321, mimeType: 'image/jpeg' });
    expect(analysis.providerLabel).toBe('Test Provider · test-model');
    expect(analysis.engineVersion).toBe('1.0.0');
    expect(analysis.breakdown).toHaveLength(8);
  });
});
