import { PHOTO_ANALYSIS_SYSTEM_PROMPT, buildPhotoAnalysisUserPrompt } from '../prompts/photo-analysis.prompt.js';
import type { PreparedImage } from '../types/analysis.js';
import type { VisionProvider } from '../ai/types.js';
import { parseAiResponse, type AiObservations } from '../schemas/ai-response.schema.js';
import { AIProviderError } from '../ai/errors.js';

export interface ValidatedVisionResult {
  observations: AiObservations;
  raw: string;
  attempts: number;
}

/**
 * Send the prepared image to the provider and validate the response strictly.
 * One retry is allowed when the validator rejects the first reply. Both failures
 * surface a friendly error. The provider is never trusted to produce the score.
 */
export async function getValidatedObservations(
  provider: VisionProvider,
  prepared: PreparedImage,
): Promise<ValidatedVisionResult> {
  const imageBase64 = prepared.buffer.toString('base64');
  let lastError = 'The AI response did not match the required schema.';

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await provider.generateJson({
        systemPrompt: PHOTO_ANALYSIS_SYSTEM_PROMPT,
        userPrompt: buildPhotoAnalysisUserPrompt(prepared.diagnostics, attempt === 0 ? undefined : lastError),
        imageBase64,
        mimeType: prepared.mimeType,
      });

      const observations = parseAiResponse(raw);
      return { observations, raw, attempts: attempt + 1 };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      lastError = error instanceof Error ? error.message : 'The AI response did not match the required schema.';
    }
  }

  throw new AIProviderError(502, 'ai_invalid_response', `The AI response could not be validated: ${lastError}`);
}
