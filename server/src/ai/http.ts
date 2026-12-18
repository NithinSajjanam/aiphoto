import { AIProviderError } from './errors.js';

export function providerHttpError(provider: string, status: number): AIProviderError {
  console.error(`[ai:${provider}] provider returned HTTP ${status}`);

  if (status === 429) {
    return new AIProviderError(503, 'ai_busy', 'The photo analyst is busy right now. Wait a moment and try again.');
  }
  if (status === 401 || status === 403) {
    return new AIProviderError(
      503,
      'ai_not_configured',
      'The AI provider rejected the server API key. Check the server configuration and try again.',
    );
  }
  if (status === 404) {
    return new AIProviderError(
      503,
      'ai_model_unavailable',
      'The configured AI model is not available. Check the model name in the server configuration.',
    );
  }
  if (status === 400 || status === 422) {
    return new AIProviderError(
      422,
      'image_not_assessable',
      'The AI provider could not assess this image. Try a clearer, standard photo.',
    );
  }
  return new AIProviderError(502, 'ai_provider_error', 'The AI provider could not complete the analysis. Please try again.');
}

export function providerNetworkError(provider: string, error: unknown): AIProviderError {
  const isTimeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
  console.error(`[ai:${provider}] ${isTimeout ? 'request timed out' : 'network request failed'}`);

  if (isTimeout) {
    return new AIProviderError(504, 'ai_timeout', 'The analysis took too long. Please try again.');
  }
  return new AIProviderError(502, 'ai_unreachable', 'Could not reach the AI provider. Check the server connection and try again.');
}
