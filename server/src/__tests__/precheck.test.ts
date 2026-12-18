import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { createApp } from '../app.js';

let flatBuffer: Buffer;
let crispBuffer: Buffer;
let darkBuffer: Buffer;

function crispSvg(width: number, height: number): string {
  const stripes = Array.from({ length: 26 }, (_, index) => {
    const x = 60 + index * 42;
    return `<rect x=\"${x}\" y=\"1080\" width=\"18\" height=\"220\" fill=\"${index % 2 === 0 ? '#f2f2f2' : '#1b1b1b'}\"/>`;
  }).join('');
  return `<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"${width}\" height=\"${height}\">
    <rect width=\"${width}\" height=\"${height}\" fill=\"#9a9a9a\"/>
    <rect x=\"0\" y=\"0\" width=\"${Math.round(width * 0.34)}\" height=\"${height}\" fill=\"#222222\"/>
    <rect x=\"${Math.round(width * 0.72)}\" y=\"0\" width=\"${Math.round(width * 0.28)}\" height=\"${height}\" fill=\"#f0f0f0\"/>
    <circle cx=\"${Math.round(width / 2)}\" cy=\"${Math.round(height * 0.38)}\" r=\"${Math.round(width * 0.18)}\" fill=\"#e6ded6\"/>
    <rect x=\"${Math.round(width * 0.32)}\" y=\"${Math.round(height * 0.62)}\" width=\"${Math.round(width * 0.36)}\" height=\"${Math.round(height * 0.26)}\" fill=\"#2e3440\"/>
    <text x=\"${Math.round(width * 0.36)}\" y=\"${Math.round(height * 0.12)}\" font-size=\"86\" font-family=\"sans-serif\" fill=\"#ffffff\">PHOTO CHECK</text>
    ${stripes}
  </svg>`;
}

beforeAll(async () => {
  flatBuffer = await sharp({
    create: { width: 800, height: 1000, channels: 3, background: { r: 160, g: 140, b: 130 } },
  })
    .jpeg()
    .toBuffer();

  crispBuffer = await sharp(Buffer.from(crispSvg(1200, 1500))).jpeg({ quality: 92 }).toBuffer();

  darkBuffer = await sharp({
    create: { width: 900, height: 1200, channels: 3, background: { r: 14, g: 14, b: 18 } },
  })
    .jpeg()
    .toBuffer();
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
