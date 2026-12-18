import type { ProviderId, VisionProvider, VisionRequest } from './types.js';
import { AIProviderError } from './errors.js';
import { providerHttpError, providerNetworkError } from './http.js';

interface OpenAIResponse {
  choices?: Array<{
    message?: { content?: string | null };
    finish_reason?: string;
  }>;
}

export class OpenAIProvider implements VisionProvider {
  readonly id: ProviderId = 'openai';
  readonly label = 'OpenAI';

  constructor(
    private readonly apiKey: string,
    readonly model: string,
  ) {}

  async generateJson(request: VisionRequest): Promise<string> {
    let response: Response;
    try {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: request.systemPrompt },
            {
              role: 'user',
              content: [
                { type: 'text', text: request.userPrompt },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${request.mimeType};base64,${request.imageBase64}`,
                    detail: 'high',
                  },
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      throw providerNetworkError(this.id, error);
    }

    if (!response.ok) {
      throw providerHttpError(this.id, response.status);
    }

    let data: OpenAIResponse;
    try {
      data = (await response.json()) as OpenAIResponse;
    } catch {
      throw new AIProviderError(502, 'ai_provider_error', 'The AI provider returned an unreadable response. Please try again.');
    }

    const choice = data.choices?.[0];
    const text = choice?.message?.content?.trim();

    if (!text) {
      console.error(`[ai:openai] empty response (finishReason=${choice?.finish_reason ?? 'unknown'})`);
      throw new AIProviderError(502, 'ai_empty_response', 'The AI provider returned no analysis. Please try again.');
    }

    return text;
  }
}
