import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { AIProviderError } from '../ai/errors.js';
import { createApp } from '../app.js';
import { makeAi, makeFakeProvider } from './helpers.js';

let jpegBuffer: Buffer;
let tinyJpegBuffer: Buffer;

beforeAll(async () => {
  jpegBuffer = await sharp({
    create: { width: 800, height: 1000, channels: 3, background: { r: 160, g: 140, b: 130 } },
  })
    .jpeg()
    .toBuffer();

  tinyJpegBuffer = await sharp({
    create: { width: 80, height: 80, channels: 3, background: { r: 100, g: 100, b: 100 } },
  })
    .jpeg()
    .toBuffer();
});

function validRaw(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ ...makeAi(), ...overrides });
}


describe('GET /api/health', () => {
  it('reports when the AI provider is configured', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      aiConfigured: true,
      provider: 'gemini',
      model: 'test-model',
      setupMessage: null,
    });
  });

  it('reports setup guidance without exposing secrets when no provider exists', async () => {
    const app = createApp({ provider: null, aiIssue: 'Add GEMINI_API_KEY to .env.' });
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.aiConfigured).toBe(false);
    expect(response.body.setupMessage).toBe('Add GEMINI_API_KEY to .env.');
    expect(response.body.provider).toBeNull();
  });
});

describe('POST /api/analyze', () => {
  it('analyzes a valid JPEG end to end', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer, { filename: 'portrait.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    expect(fake.calls).toBe(1);
    expect(response.body.analysis).toMatchObject({
      rating: 8.2,
      weightedScore: 81.5,
      verdict: 'suitable',
      providerLabel: 'Test Provider · test-model',
      image: { name: 'portrait.jpg', width: 800, height: 1000, mimeType: 'image/jpeg' },
    });
    expect(response.body.analysis.breakdown).toHaveLength(8);
    expect(response.body.analysis.id).toEqual(expect.any(String));
    expect(response.body.analysis.adjustments).toEqual([]);
    expect(fake.prompts[0]).toContain('Mean luminance');
  });

  it('returns a clear error when no photo is sent', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app).post('/api/analyze');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('photo_required');
  });

  it('rejects an unsupported file by its real signature, not its name', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', Buffer.from('this is not an image'), { filename: 'fake.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('unsupported_format');
    expect(fake.calls).toBe(0);
  });

  it('rejects a corrupted JPEG', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer.subarray(0, 120), { filename: 'broken.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('corrupted_image');
    expect(fake.calls).toBe(0);
  });

  it('rejects an image that is too small to assess', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', tinyJpegBuffer, { filename: 'tiny.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('image_too_small');
  });

  it('rejects files larger than 10 MB', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });
    const huge = Buffer.alloc(10 * 1024 * 1024 + 1, 1);

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', huge, { filename: 'huge.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('file_too_large');
  });

  it('retries once when the AI returns invalid JSON, then succeeds', async () => {
    const fake = makeFakeProvider((call) => (call === 0 ? 'not json at all' : validRaw()));
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer, { filename: 'portrait.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    expect(fake.calls).toBe(2);
    expect(fake.prompts[1]).toContain('rejected by the response validator');
    expect(response.body.analysis.rating).toBe(8.2);
  });

  it('fails with a friendly error after two invalid AI replies', async () => {
    const fake = makeFakeProvider(() => JSON.stringify({ hello: 'world' }));
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer, { filename: 'portrait.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('ai_invalid_response');
    expect(fake.calls).toBe(2);
  });

  it('maps an AI provider failure to a friendly error without leaking details', async () => {
    const fake = makeFakeProvider(() => {
      throw new AIProviderError(503, 'ai_busy', 'The photo analyst is busy right now. Wait a moment and try again.');
    });
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer, { filename: 'portrait.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: { code: 'ai_busy', message: 'The photo analyst is busy right now. Wait a moment and try again.' },
    });
  });

  it('returns 503 before reading the upload when no AI key is set', async () => {
    const app = createApp({ provider: null, aiIssue: 'No AI key is set on the server.' });

    const response = await request(app)
      .post('/api/analyze')
      .attach('photo', jpegBuffer, { filename: 'portrait.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('ai_not_configured');
  });
});

describe('POST /api/analyze/batch', () => {
  it('analyzes three photos separately and returns a ranking', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze/batch')
      .attach('photos', jpegBuffer, { filename: 'one.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpegBuffer, { filename: 'two.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpegBuffer, { filename: 'three.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    expect(fake.calls).toBe(3);
    expect(response.body.items).toHaveLength(3);
    expect(response.body.items.every((item: { ok: boolean }) => item.ok)).toBe(true);
    expect(response.body.ranking).toHaveLength(3);
    expect(response.body.summary.comparedCount).toBe(3);
    expect(new Set(response.body.ranking.map((entry: { analysis: { id: string } }) => entry.analysis.id)).size).toBe(3);
  });

  it('requires exactly three photos', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze/batch')
      .attach('photos', jpegBuffer, { filename: 'one.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpegBuffer, { filename: 'two.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('three_photos_required');
    expect(fake.calls).toBe(0);
  });

  it('reports a bad file in one slot without crashing the other slots', async () => {
    const fake = makeFakeProvider(() => validRaw());
    const app = createApp({ provider: fake.provider });

    const response = await request(app)
      .post('/api/analyze/batch')
      .attach('photos', Buffer.from('not an image'), { filename: 'bad.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpegBuffer, { filename: 'two.jpg', contentType: 'image/jpeg' })
      .attach('photos', jpegBuffer, { filename: 'three.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({ index: 0, ok: false, error: { code: 'unsupported_format' } });
    expect(response.body.items[1].ok).toBe(true);
    expect(response.body.items[2].ok).toBe(true);
    expect(response.body.ranking).toHaveLength(2);
    expect(response.body.ranking.every((entry: { originalIndex: number }) => entry.originalIndex !== 0)).toBe(true);
  });
});

describe('POST /api/precheck', () => {
  it('returns five objective checks even when no AI provider is configured', async () => {
    const app = createApp({ provider: null, aiIssue: 'No key.' });

    const response = await request(app)
      .post('/api/precheck')
      .attach('photo', crispBuffer, { filename: 'crisp.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    const { precheck } = response.body;
    expect(precheck.checks.map((check: { id: string }) => check.id)).toEqual([
      'resolution',
      'exposure',
      'contrast',
      'detail',
      'framing',
    ]);
    expect(precheck.image).toMatchObject({ name: 'crisp.jpg', width: 1200, height: 1500, format: 'JPG' });
    expect(precheck.orientation).toBe('portrait');
    expect(precheck.counts).toEqual({ pass: 5, warn: 0, fix: 0 });
    expect(precheck.readiness).toBe(100);
    expect(precheck.readinessLabel).toBe('Frame-ready');
  });

  it('flags a flat, small, low-detail photo and lowers readiness', async () => {
    const app = createApp({ provider: null });

    const response = await request(app)
      .post('/api/precheck')
      .attach('photo', flatBuffer, { filename: 'flat.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    const { precheck } = response.body;
    const byId = Object.fromEntries(
      precheck.checks.map((check: { id: string; status: string }) => [check.id, check.status]),
    );
    expect(byId.resolution).toBe('warn');
    expect(byId.contrast).toBe('fix');
    expect(byId.detail).toBe('fix');
    expect(precheck.counts).toEqual({ pass: 2, warn: 1, fix: 2 });
    expect(precheck.readiness).toBe(52);
    expect(precheck.readinessLabel).toBe('Retake or crop first');
    expect(precheck.checks.find((check: { id: string }) => check.id === 'contrast').tip).toEqual(expect.any(String));
  });

  it('flags a very dark image under exposure', async () => {
    const app = createApp({ provider: null });

    const response = await request(app)
      .post('/api/precheck')
      .attach('photo', darkBuffer, { filename: 'dark.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    const exposure = response.body.precheck.checks.find((check: { id: string }) => check.id === 'exposure');
    expect(exposure.status).toBe('fix');
  });

  it('requires a photo and rejects unsupported files', async () => {
    const app = createApp({ provider: null });

    const missing = await request(app).post('/api/precheck');
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('photo_required');

    const fake = await request(app)
      .post('/api/precheck')
      .attach('photo', Buffer.from('not an image'), { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(fake.status).toBe(415);
    expect(fake.body.error.code).toBe('unsupported_format');
  });
});

describe('POST /api/quick-fix', () => {
  it('returns a 4:5 JPEG preview with a list of technical changes, without an AI key', async () => {
    const app = createApp({ provider: null });

    const response = await request(app)
      .post('/api/quick-fix')
      .attach('photo', darkBuffer, { filename: 'night-photo.png', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    const { preview } = response.body;
    expect(preview).toMatchObject({ width: 1080, height: 1350, mimeType: 'image/jpeg' });
    expect(preview.filename).toBe('night-photo-datepe-quick-fix.jpg');
    expect(preview.changes[0]).toContain('Centre crop to 4:5');
    expect(preview.changes.some((change: string) => change.includes('Raised exposure'))).toBe(true);
    expect(preview.changes.some((change: string) => change.includes('contrast'))).toBe(true);

    const decoded = Buffer.from(preview.dataBase64, 'base64');
    expect(decoded.length).toBe(preview.bytes);
    const metadata = await sharp(decoded).metadata();
    expect(metadata.format).toBe('jpeg');
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1350);
  });

  it('keeps neutral photos unchanged apart from the crop', async () => {
    const app = createApp({ provider: null });

    const response = await request(app)
      .post('/api/quick-fix')
      .attach('photo', crispBuffer, { filename: 'crisp.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(200);
    expect(response.body.preview.changes).toHaveLength(2);
    expect(response.body.preview.changes[1]).toContain('left unchanged');
  });

  it('requires a photo', async () => {
    const app = createApp({ provider: null });
    const response = await request(app).post('/api/quick-fix');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('photo_required');
  });
});
