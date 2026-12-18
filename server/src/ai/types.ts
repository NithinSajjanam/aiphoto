export type ProviderId = 'gemini' | 'openai' | 'nvidia';

export interface VisionRequest {
  systemPrompt: string;
  userPrompt: string;
  imageBase64: string;
  mimeType: string;
}

/**
 * Provider-neutral interface. The scoring engine never talks to a vendor SDK directly.
 */
export interface VisionProvider {
  readonly id: ProviderId;
  readonly label: string;
  readonly model: string;
  generateJson(request: VisionRequest): Promise<string>;
}
