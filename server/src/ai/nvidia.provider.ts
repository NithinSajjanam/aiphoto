import type { ProviderId, VisionProvider, VisionRequest } from './types.js';
import { AIProviderError } from './errors.js';
import { providerHttpError, providerNetworkError } from './http.js';

const NVIDIA_CHAT_COMPLETIONS_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';

interface NvidiaResponse {
  choices?: Array<{
    message?: { content?: string | null };
    finish_reason?: string | null;
  }>;
}

/**
 * NVIDIA hosted NIM models use an OpenAI-compatible chat completions API.
 * JSON mode (response_format / guided_json) is not dependable across hosted models,
 * so the prompt asks for JSON only and the vision service validates it strictly.
 */
export class NvidiaProvider implements VisionProvider {
  readonly id: ProviderId = 'nvidia';
  readonly label = 'NVIDIA NIM';

  constructor(
    private readonly apiKey: string,
    readonly model: string,
  ) {}

  async generateJson(request: VisionRequest): Promise<string> {
    let response: Response;
    try {
      response = await fetch(NVIDIA_CHAT_COMPLETIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.2,
          top_p: 0.9,
          max_tokens: 4096,
          stream: false,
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

    let data: NvidiaResponse;
    try {
      data = (await response.json()) as NvidiaResponse;
    } catch {
      throw new AIProviderError(502, 'ai_provider_error', 'The AI provider returned an unreadable response. Please try again.');
    }

    const choice = data.choices?.[0];
    const text = choice?.message?.content?.trim();

    if (!text) {
      console.error(`[ai:nvidia] empty response (finishReason=${choice?.finish_reason ?? 'unknown'})`);
      throw new AIProviderError(502, 'ai_empty_response', 'The AI provider returned no analysis. Please try again.');
    }

    return text;
  }
}
