import { describe, expect, it } from 'vitest';
import { parseAiResponse } from '../schemas/ai-response.schema.js';
import { makeAi } from './helpers.js';

describe('parseAiResponse', () => {
  it('accepts a complete, valid response', async () => {
    const parsed = parseAiResponse(JSON.stringify(makeAi()));
    expect(parsed.observations).toHaveLength(8);
    expect(parsed.suggestedVerdict).toBe('suitable');
  });

  it('accepts a JSON object wrapped in a code fence', async () => {
    const parsed = parseAiResponse(`\`\`\`json\n${JSON.stringify(makeAi())}\n\`\`\``);
    expect(parsed.observations).toHaveLength(8);
  });

  it('rejects malformed JSON', async () => {
    expect(() => parseAiResponse('{\"observations\": [')).toThrow(/JSON/i);
  });

  it('rejects a missing scoring dimension', async () => {
    const ai = makeAi();
    const response = { ...ai, observations: ai.observations.slice(0, 7) };
    expect(() => parseAiResponse(JSON.stringify(response))).toThrow(/observations|Missing factor/i);
  });

  it('rejects a duplicate scoring dimension', async () => {
    const ai = makeAi();
    const first = ai.observations[0]!;
    const response = { ...ai, observations: [...ai.observations.slice(0, 7), { ...first }] };
    expect(() => parseAiResponse(JSON.stringify(response))).toThrow(/Duplicate factor/i);
  });

  it('rejects an out-of-range score', async () => {
    const ai = makeAi();
    const response = {
      ...ai,
      observations: ai.observations.map((item, index) => (index === 0 ? { ...item, score: 11 } : item)),
    };
    expect(() => parseAiResponse(JSON.stringify(response))).toThrow(/score/i);
  });

  it('rejects negative scores and non-numeric scores', async () => {
    const ai = makeAi();
    const negative = {
      ...ai,
      observations: ai.observations.map((item, index) => (index === 1 ? { ...item, score: -1 } : item)),
    };
    expect(() => parseAiResponse(JSON.stringify(negative))).toThrow(/score/i);

    const textScore = {
      ...ai,
      observations: ai.observations.map((item, index) => (index === 1 ? { ...item, score: '8' } : item)),
    };
    expect(() => parseAiResponse(JSON.stringify(textScore))).toThrow(/score/i);
  });

  it('rejects unexpected fields at the top level and inside observations', async () => {
    const ai = makeAi();
    expect(() => parseAiResponse(JSON.stringify({ ...ai, rating: 9.5 }))).toThrow(/Unrecognized key/i);
    expect(() =>
      parseAiResponse(
        JSON.stringify({
          ...ai,
          observations: ai.observations.map((item, index) => (index === 0 ? { ...item, extra: true } : item)),
        }),
      ),
    ).toThrow(/Unrecognized key/i);
  });

  it('rejects an unknown factor id', async () => {
    const ai = makeAi();
    const response = {
      ...ai,
      observations: ai.observations.map((item, index) => (index === 0 ? { ...item, factor: 'attractiveness' } : item)),
    };
    expect(() => parseAiResponse(JSON.stringify(response))).toThrow();
  });

  it('rejects an invalid suggested verdict', async () => {
    const ai = makeAi();
    expect(() => parseAiResponse(JSON.stringify({ ...ai, suggestedVerdict: 'maybe' }))).toThrow(/suggestedVerdict/i);
  });
});
