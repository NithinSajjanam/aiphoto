import sharp from 'sharp';
import { prepareImage } from './image.service.js';

export const QUICK_FIX_WIDTH = 1080;
export const QUICK_FIX_HEIGHT = 1350;

export interface QuickFixResult {
  width: number;
  height: number;
  mimeType: 'image/jpeg';
  bytes: number;
  filename: string;
  changes: string[];
  dataBase64: string;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

/**
 * Build a technical preview only: centre crop to 4:5, gentle exposure and
 * contrast corrections where measured values are outside a neutral range,
 * and light sharpening when measured detail is low. No generative AI is used,
 * nothing about the person is changed, and the result is returned in memory.
 */
export async function buildQuickFix(input: Buffer, originalName: string): Promise<QuickFixResult> {
  const prepared = await prepareImage(input, originalName);
  const { brightness, contrast, sharpness } = prepared.diagnostics;
  const changes: string[] = [];

  let pipeline = sharp(prepared.buffer)
    .rotate()
    .resize({ width: QUICK_FIX_WIDTH, height: QUICK_FIX_HEIGHT, fit: 'cover', position: 'centre' });
  changes.push(`Centre crop to 4:5 at ${QUICK_FIX_WIDTH} × ${QUICK_FIX_HEIGHT} px.`);

  let brightnessFactor = 1;
  if (brightness < 0.42) {
    brightnessFactor = clamp(0.5 / Math.max(brightness, 0.05), 1.03, 1.32);
  } else if (brightness > 0.68) {
    brightnessFactor = clamp(0.6 / brightness, 0.8, 0.97);
  }
  if (Math.abs(brightnessFactor - 1) >= 0.03) {
    pipeline = pipeline.modulate({ brightness: brightnessFactor });
    const percent = Math.round(Math.abs(brightnessFactor - 1) * 100);
    changes.push(
      brightnessFactor > 1
        ? `Raised exposure by about ${percent}% to bring back shadow detail.`
        : `Lowered exposure by about ${percent}% to protect bright areas.`,
    );
  }

  if (contrast < 0.16) {
    const slope = 1.12;
    pipeline = pipeline.linear(slope, -Math.round((slope - 1) * 128));
    changes.push('Added gentle contrast to separate light and dark areas.');
  }

  if (sharpness < 90) {
    pipeline = pipeline.sharpen({ sigma: 0.8 });
    changes.push('Applied light sharpening to support fine detail.');
  }

  if (changes.length === 1) {
    changes.push('Exposure, contrast and detail were already in a neutral range, so they were left unchanged.');
  }

  const { data, info } = await pipeline.jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer({ resolveWithObject: true });

  const base = prepared.name.replace(/\.[^.]+$/, '') || 'photo';
  return {
    width: info.width,
    height: info.height,
    mimeType: 'image/jpeg',
    bytes: data.length,
    filename: `${base}-datepe-quick-fix.jpg`,
    changes,
    dataBase64: data.toString('base64'),
  };
}
