import { GeminiProvider } from './gemini.provider.js';
import { NvidiaProvider } from './nvidia.provider.js';
import { OpenAIProvider } from './openai.provider.js';
import type { VisionProvider } from './types.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash';
export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
export const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b';

export interface AIResolution {
  provider: VisionProvider | null;
  issue: string | null;
}

const SETUP_MESSAGE =
  'No AI key is set on the server. Add GEMINI_API_KEY, OPENAI_API_KEY or NVIDIA_API_KEY to .env, then restart the server.';

/**
 * Resolve the configured provider without ever exposing key values.
 */
export function resolveAI(env: NodeJS.ProcessEnv = process.env): AIResolution {
  const requested = (env.AI_PROVIDER ?? 'auto').trim().toLowerCase();
  const geminiKey = env.GEMINI_API_KEY?.trim() ?? '';
  const openaiKey = env.OPENAI_API_KEY?.trim() ?? '';
  const nvidiaKey = env.NVIDIA_API_KEY?.trim() ?? '';
  const geminiModel = env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const openaiModel = env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
  const nvidiaModel = env.NVIDIA_MODEL?.trim() || DEFAULT_NVIDIA_MODEL;

  if (requested === 'gemini') {
    if (!geminiKey) {
      return { provider: null, issue: 'AI_PROVIDER is set to gemini, but GEMINI_API_KEY is empty. Add the key to .env and restart.' };
    }
    return { provider: new GeminiProvider(geminiKey, geminiModel), issue: null };
  }

  if (requested === 'openai') {
    if (!openaiKey) {
      return { provider: null, issue: 'AI_PROVIDER is set to openai, but OPENAI_API_KEY is empty. Add the key to .env and restart.' };
    }
    return { provider: new OpenAIProvider(openaiKey, openaiModel), issue: null };
  }

  if (requested === 'nvidia') {
    if (!nvidiaKey) {
      return { provider: null, issue: 'AI_PROVIDER is set to nvidia, but NVIDIA_API_KEY is empty. Add the key to .env and restart.' };
    }
    return { provider: new NvidiaProvider(nvidiaKey, nvidiaModel), issue: null };
  }

  if (requested !== 'auto') {
    return { provider: null, issue: 'AI_PROVIDER must be auto, gemini, openai or nvidia. Check .env and restart the server.' };
  }

  if (geminiKey) {
    return { provider: new GeminiProvider(geminiKey, geminiModel), issue: null };
  }
  if (openaiKey) {
    return { provider: new OpenAIProvider(openaiKey, openaiModel), issue: null };
  }
  if (nvidiaKey) {
    return { provider: new NvidiaProvider(nvidiaKey, nvidiaModel), issue: null };
  }

  return { provider: null, issue: SETUP_MESSAGE };
}
