import type { ProviderId, VisionProvider, VisionRequest } from './types.js';
import { AIProviderError } from './errors.js';
import { providerHttpError, providerNetworkError } from './http.js';

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
}

export class GeminiProvider implements VisionProvider {
  readonly id: ProviderId = 'gemini';
  readonly label = 'Google Gemini';

  constructor(
    private readonly apiKey: string,
    readonly model: string,
  ) {}

  async generateJson(request: VisionRequest): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: request.systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [
                { text: request.userPrompt },
                { inline_data: { mime_type: request.mimeType, data: request.imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      throw providerNetworkError(this.id, error);
    }

    if (!response.ok) {
      throw providerHttpError(this.id, response.status);
    }

    let data: GeminiResponse;
    try {
      data = (await response.json()) as GeminiResponse;
    } catch {
      throw new AIProviderError(502, 'ai_provider_error', 'The AI provider returned an unreadable response. Please try again.');
    }

    if (data.promptFeedback?.blockReason) {
      throw new AIProviderError(422, 'image_not_assessable', 'The AI provider could not assess this image. Try a clearer photo.');
    }

    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.map((part) => part.text ?? '').join('').trim();

    if (!text) {
      console.error(`[ai:gemini] empty response (finishReason=${candidate?.finishReason ?? 'unknown'})`);
      throw new AIProviderError(502, 'ai_empty_response', 'The AI provider returned no analysis. Please try again.');
    }

    return text;
  }
}
