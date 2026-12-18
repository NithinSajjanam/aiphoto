import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiProvider } from '../ai/gemini.provider.js';
import { DEFAULT_GEMINI_MODEL, DEFAULT_NVIDIA_MODEL, resolveAI } from '../ai/index.js';
import { NvidiaProvider } from '../ai/nvidia.provider.js';
import { OpenAIProvider } from '../ai/openai.provider.js';

const REQUEST = {
  systemPrompt: 'system prompt',
  userPrompt: 'user prompt',
  imageBase64: 'QUJD',
  mimeType: 'image/jpeg',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GeminiProvider', () => {
  it('sends an inline image and requests JSON without putting the key in the URL', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{\"ok\":true}' }] } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const provider = new GeminiProvider('test-gemini-key', 'gemini-test');
    await expect(provider.generateJson(REQUEST)).resolves.toBe('{\"ok\":true}');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
    expect(url).not.toContain('test-gemini-key');

    const headers = init.headers as Record<string, string>;
    expect(headers['x-goog-api-key']).toBe('test-gemini-key');

    const body = JSON.parse(String(init.body));
    expect(body.system_instruction.parts[0].text).toBe('system prompt');
    expect(body.contents[0].parts[0]).toEqual({ text: 'user prompt' });
    expect(body.contents[0].parts[1]).toEqual({
      inline_data: { mime_type: 'image/jpeg', data: 'QUJD' },
    });
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('maps a rate limit to a friendly busy error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 429 })));
    const provider = new GeminiProvider('test-key', 'gemini-test');

    await expect(provider.generateJson(REQUEST)).rejects.toMatchObject({
      status: 503,
      code: 'ai_busy',
    });
  });

  it('maps a rejected key without leaking it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })));
    const provider = new GeminiProvider('secret-key-value', 'gemini-test');

    await expect(provider.generateJson(REQUEST)).rejects.toMatchObject({
      status: 503,
      code: 'ai_not_configured',
    });
  });

  it('rejects an empty candidate response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ candidates: [{ finishReason: 'SAFETY' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );
    const provider = new GeminiProvider('test-key', 'gemini-test');

    await expect(provider.generateJson(REQUEST)).rejects.toMatchObject({
      status: 502,
      code: 'ai_empty_response',
    });
  });
});

describe('OpenAIProvider', () => {
  it('sends a data URL image and requests a JSON object', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '{\"ok\":true}' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const provider = new OpenAIProvider('test-openai-key', 'gpt-test');
    await expect(provider.generateJson(REQUEST)).resolves.toBe('{\"ok\":true}');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-openai-key');

    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('gpt-test');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.messages[0]).toEqual({ role: 'system', content: 'system prompt' });
    expect(body.messages[1].content[0]).toEqual({ type: 'text', text: 'user prompt' });
    expect(body.messages[1].content[1].image_url.url).toBe('data:image/jpeg;base64,QUJD');
  });

  it('maps a rejected key and a timeout to friendly errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })));
    const unauthorized = new OpenAIProvider('test-key', 'gpt-test');
    await expect(unauthorized.generateJson(REQUEST)).rejects.toMatchObject({
      status: 503,
      code: 'ai_not_configured',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('The operation was aborted.', 'TimeoutError');
      }),
    );
    const slow = new OpenAIProvider('test-key', 'gpt-test');
    await expect(slow.generateJson(REQUEST)).rejects.toMatchObject({
      status: 504,
      code: 'ai_timeout',
    });
  });
});

describe('NvidiaProvider', () => {
  it('sends a base64 data URL image to the NVIDIA chat completions endpoint', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '{\"ok\":true}' }, finish_reason: 'stop' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const provider = new NvidiaProvider('test-nvidia-key', 'nvidia-test');
    expect(provider.id).toBe('nvidia');
    await expect(provider.generateJson(REQUEST)).resolves.toBe('{\"ok\":true}');

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://integrate.api.nvidia.com/v1/chat/completions');
    expect(url).not.toContain('test-nvidia-key');

    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-nvidia-key');
    expect(headers.Accept).toBe('application/json');

    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('nvidia-test');
    expect(body.stream).toBe(false);
    expect(body.temperature).toBe(0.2);
    expect(body.max_tokens).toBe(4096);
    // Hosted NVIDIA models do not reliably support JSON mode; strict validation happens in the vision service.
    expect(body.response_format).toBeUndefined();
    expect(body.messages[0]).toEqual({ role: 'system', content: 'system prompt' });
    expect(body.messages[1].content[0]).toEqual({ type: 'text', text: 'user prompt' });
    expect(body.messages[1].content[1]).toEqual({
      type: 'image_url',
      image_url: { url: 'data:image/jpeg;base64,QUJD' },
    });
  });

  it('maps NVIDIA HTTP errors to the same friendly errors without leaking the key', async () => {
    const cases: Array<[number, number, string]> = [
      [429, 503, 'ai_busy'],
      [401, 503, 'ai_not_configured'],
      [403, 503, 'ai_not_configured'],
      [404, 503, 'ai_model_unavailable'],
      [400, 422, 'image_not_assessable'],
      [422, 422, 'image_not_assessable'],
      [500, 502, 'ai_provider_error'],
    ];

    for (const [upstreamStatus, status, code] of cases) {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: upstreamStatus })));
      const provider = new NvidiaProvider('secret-nvidia-key', 'nvidia-test');
      const error = await provider.generateJson(REQUEST).catch((caught: unknown) => caught);

      expect(error).toMatchObject({ status, code });
      expect((error as Error).message).not.toContain('secret-nvidia-key');
    }
  });

  it('maps a timeout and a network failure to friendly errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('The operation was aborted.', 'TimeoutError');
      }),
    );
    await expect(new NvidiaProvider('test-key', 'nvidia-test').generateJson(REQUEST)).rejects.toMatchObject({
      status: 504,
      code: 'ai_timeout',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed');
      }),
    );
    await expect(new NvidiaProvider('test-key', 'nvidia-test').generateJson(REQUEST)).rejects.toMatchObject({
      status: 502,
      code: 'ai_unreachable',
    });
  });

  it('rejects an empty reply, missing choices and an unreadable body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ choices: [{ message: { content: null }, finish_reason: 'length' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );
    await expect(new NvidiaProvider('test-key', 'nvidia-test').generateJson(REQUEST)).rejects.toMatchObject({
      status: 502,
      code: 'ai_empty_response',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({}), { status: 200, headers: { 'Content-Type': 'application/json' } })),
    );
    await expect(new NvidiaProvider('test-key', 'nvidia-test').generateJson(REQUEST)).rejects.toMatchObject({
      status: 502,
      code: 'ai_empty_response',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not json', { status: 200, headers: { 'Content-Type': 'text/plain' } })),
    );
    await expect(new NvidiaProvider('test-key', 'nvidia-test').generateJson(REQUEST)).rejects.toMatchObject({
      status: 502,
      code: 'ai_empty_response',
    });
  });
});

describe('resolveAI', () => {
  it('reports a setup issue when no key exists', () => {
    const resolution = resolveAI({});
    expect(resolution.provider).toBeNull();
    expect(resolution.issue).toContain('GEMINI_API_KEY');
    expect(resolution.issue).toContain('OPENAI_API_KEY');
    expect(resolution.issue).toContain('NVIDIA_API_KEY');
  });

  it('prefers Gemini in auto mode when all keys are present', () => {
    const resolution = resolveAI({
      GEMINI_API_KEY: 'gemini-secret',
      OPENAI_API_KEY: 'openai-secret',
      NVIDIA_API_KEY: 'nvidia-secret',
    });
    expect(resolution.provider).toMatchObject({ id: 'gemini', model: DEFAULT_GEMINI_MODEL });
    expect(resolution.issue).toBeNull();
  });

  it('falls back to OpenAI in auto mode when only its key is present', () => {
    const resolution = resolveAI({ OPENAI_API_KEY: 'openai-secret' });
    expect(resolution.provider).toMatchObject({ id: 'openai' });
    expect(resolution.issue).toBeNull();
  });

  it('falls back to NVIDIA in auto mode when only its key is present', () => {
    const resolution = resolveAI({ NVIDIA_API_KEY: 'nvidia-secret' });
    expect(resolution.provider).toMatchObject({ id: 'nvidia', model: DEFAULT_NVIDIA_MODEL });
    expect(resolution.issue).toBeNull();

    const openaiBeforeNvidia = resolveAI({ OPENAI_API_KEY: 'openai-secret', NVIDIA_API_KEY: 'nvidia-secret' });
    expect(openaiBeforeNvidia.provider).toMatchObject({ id: 'openai' });
  });

  it('respects an explicit provider choice and explains a missing key', () => {
    const openai = resolveAI({
      AI_PROVIDER: 'openai',
      GEMINI_API_KEY: 'gemini-secret',
      OPENAI_API_KEY: 'openai-secret',
    });
    expect(openai.provider).toMatchObject({ id: 'openai' });

    const nvidia = resolveAI({
      AI_PROVIDER: 'nvidia',
      GEMINI_API_KEY: 'gemini-secret',
      OPENAI_API_KEY: 'openai-secret',
      NVIDIA_API_KEY: 'nvidia-secret',
      NVIDIA_MODEL: 'nvidia/custom-vl',
    });
    expect(nvidia.provider).toMatchObject({ id: 'nvidia', label: 'NVIDIA NIM', model: 'nvidia/custom-vl' });

    const missing = resolveAI({ AI_PROVIDER: 'gemini' });
    expect(missing.provider).toBeNull();
    expect(missing.issue).toContain('GEMINI_API_KEY');

    const missingNvidia = resolveAI({ AI_PROVIDER: 'nvidia' });
    expect(missingNvidia.provider).toBeNull();
    expect(missingNvidia.issue).toContain('NVIDIA_API_KEY');

    const invalid = resolveAI({ AI_PROVIDER: 'something-else' });
    expect(invalid.provider).toBeNull();
    expect(invalid.issue).toContain('auto, gemini, openai or nvidia');
  });

  it('never includes key values in a setup issue', () => {
    const resolution = resolveAI({ AI_PROVIDER: 'openai', GEMINI_API_KEY: 'gemini-secret-value' });
    expect(resolution.issue).not.toContain('gemini-secret-value');

    const nvidiaMissing = resolveAI({ AI_PROVIDER: 'nvidia', GEMINI_API_KEY: 'gemini-secret-value', OPENAI_API_KEY: 'openai-secret-value' });
    expect(nvidiaMissing.issue).not.toContain('gemini-secret-value');
    expect(nvidiaMissing.issue).not.toContain('openai-secret-value');
  });
});
