import { z } from 'zod';
import { FACTOR_IDS, type FactorId } from '../data/factors.js';

const factorEnum = z.enum([...FACTOR_IDS] as [FactorId, ...FactorId[]]);
const shortText = (min: number, max: number) => z.string().trim().min(min).max(max);

export const observationSchema = z
  .object({
    factor: factorEnum,
    score: z.number().min(0).max(10),
    evidence: shortText(4, 400),
    explanation: shortText(4, 400),
    recommendation: shortText(4, 400),
  })
  .strict();

export const contextSchema = z
  .object({
    multiplePeople: z.boolean(),
    subjectUnclear: z.boolean(),
    faceObscured: z.boolean(),
    heavyFiltering: z.boolean(),
  })
  .strict();

export const aiResponseSchema = z
  .object({
    observations: z.array(observationSchema).length(FACTOR_IDS.length),
    context: contextSchema,
    strengths: z.array(shortText(3, 300)).max(5),
    weaknesses: z.array(shortText(3, 300)).max(5),
    limitations: z.array(shortText(3, 300)).max(6),
    safetyFlags: z.array(shortText(3, 300)).max(5),
    suggestedVerdict: z.enum(['suitable', 'suitable_with_improvements', 'not_recommended']),
  })
  .strict()
  .superRefine((value, ctx) => {
    const seen = new Set<FactorId>();
    for (const observation of value.observations) {
      if (seen.has(observation.factor)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['observations'],
          message: `Duplicate factor: ${observation.factor}`,
        });
      }
      seen.add(observation.factor);
    }
    for (const id of FACTOR_IDS) {
      if (!seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['observations'],
          message: `Missing factor: ${id}`,
        });
      }
    }
  });

export type AiObservations = z.infer<typeof aiResponseSchema>;
export type AiObservation = z.infer<typeof observationSchema>;

/**
 * Models sometimes wrap JSON in code fences or add a sentence. We accept a single
 * JSON object only after extraction, then the strict schema rejects missing or extra fields.
 */
export function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Response is not valid JSON.');
  }
}

export function parseAiResponse(raw: string): AiObservations {
  const candidate = extractJsonObject(raw);
  const result = aiResponseSchema.safeParse(candidate);
  if (!result.success) {
    const first = result.error.issues[0];
    const location = first?.path.join('.') || 'response';
    throw new Error(`${location}: ${first?.message ?? 'invalid response'}`);
  }
  return result.data;
}
