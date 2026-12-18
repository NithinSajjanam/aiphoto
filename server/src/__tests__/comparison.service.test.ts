import { describe, expect, it } from 'vitest';
import { rankAnalyses } from '../services/comparison.service.js';
import { makeAnalysis } from './helpers.js';

describe('rankAnalyses', () => {
  it('orders three photos by weighted score without matching identities', async () => {
    const first = makeAnalysis({}, {}, { id: 'photo-1' });
    const second = makeAnalysis({ lighting: 4 }, {}, { id: 'photo-2' });
    const third = makeAnalysis({ lighting: 2 }, {}, { id: 'photo-3' });

    const { ranking, summary } = rankAnalyses([
      { originalIndex: 0, analysis: first },
      { originalIndex: 1, analysis: second },
      { originalIndex: 2, analysis: third },
    ]);

    expect(ranking.map((entry) => entry.originalIndex)).toEqual([0, 1, 2]);
    expect(ranking.map((entry) => entry.rank)).toEqual([1, 2, 3]);
    expect(ranking.map((entry) => entry.analysis.id)).toEqual(['photo-1', 'photo-2', 'photo-3']);
    expect(ranking.every((entry) => !entry.tied)).toBe(true);
    expect(summary?.headline).toBe('Photo 1 is your strongest primary profile photo.');
    expect(summary?.bestPhotoId).toBe('photo-1');
    expect(summary?.gapPoints).toBe(9);
    expect(summary?.gapRating).toBe(0.9);
    expect(summary?.detail).toContain('0.9 rating points above');
    expect(summary?.keyDifferences[0]).toMatchObject({
      factorId: 'lighting',
      label: 'Lighting',
      deltaPoints: 9,
    });
  });

  it('sorts reports that arrive out of order', async () => {
    const weak = makeAnalysis({ lighting: 2 }, {}, { id: 'weak' });
    const strong = makeAnalysis({}, {}, { id: 'strong' });
    const middle = makeAnalysis({ composition: 4 }, {}, { id: 'middle' });

    const { ranking } = rankAnalyses([
      { originalIndex: 0, analysis: weak },
      { originalIndex: 1, analysis: strong },
      { originalIndex: 2, analysis: middle },
    ]);

    expect(ranking.map((entry) => entry.analysis.id)).toEqual(['strong', 'middle', 'weak']);
    expect(ranking.map((entry) => entry.originalIndex)).toEqual([1, 2, 0]);
    expect(ranking[0]?.rank).toBe(1);
  });

  it('marks equal photos as tied and names them both', async () => {
    const first = makeAnalysis({}, {}, { id: 'tie-a' });
    const second = makeAnalysis({}, {}, { id: 'tie-b' });
    const third = makeAnalysis({ lighting: 3 }, {}, { id: 'lower' });

    const { ranking, summary } = rankAnalyses([
      { originalIndex: 0, analysis: first },
      { originalIndex: 1, analysis: second },
      { originalIndex: 2, analysis: third },
    ]);

    expect(ranking[0]?.tied).toBe(true);
    expect(ranking[1]?.tied).toBe(true);
    expect(ranking[2]?.tied).toBe(false);
    expect(summary?.tiedAtTop).toBe(true);
    expect(summary?.headline).toBe('Photo 1 and Photo 2 tie for your strongest primary profile photo.');
  });

  it('lists all three photos clearly when every score ties', async () => {
    const entries = [0, 1, 2].map((index) => ({ originalIndex: index, analysis: makeAnalysis({}, {}, { id: `all-tie-${index}` }) }));
    const { ranking, summary } = rankAnalyses(entries);

    expect(ranking.every((entry) => entry.tied)).toBe(true);
    expect(summary?.tiedAtTop).toBe(true);
    expect(summary?.headline).toBe('Photo 1, Photo 2 and Photo 3 tie for your strongest primary profile photo.');
  });

  it('uses face visibility and image quality as deterministic tie-breakers', async () => {
    const a = makeAnalysis({ faceVisibility: 10, background: 6 }, {}, { id: 'a' });
    const b = makeAnalysis({ faceVisibility: 8, background: 10 }, {}, { id: 'b' });

    // Both total 81.5 because face visibility has weight 20 and background weight 10.
    expect(a.weightedScore).toBe(b.weightedScore);
    const { ranking, summary } = rankAnalyses([
      { originalIndex: 0, analysis: a },
      { originalIndex: 1, analysis: b },
    ]);
    expect(ranking.map((entry) => entry.analysis.id)).toEqual(['a', 'b']);
    expect(summary?.tiedAtTop).toBe(false);
    expect(summary?.headline).toBe('Photo 1 is your strongest primary profile photo.');
  });

  it('handles a single valid photo and an empty list', async () => {
    const only = makeAnalysis({}, {}, { id: 'only' });
    const single = rankAnalyses([{ originalIndex: 2, analysis: only }]);
    expect(single.ranking).toHaveLength(1);
    expect(single.summary?.headline).toBe('Only Photo 3 produced a valid analysis.');
    expect(single.summary?.comparedCount).toBe(1);

    expect(rankAnalyses([])).toEqual({ ranking: [], summary: null });
  });
});
