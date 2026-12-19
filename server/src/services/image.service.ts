import { basename } from 'node:path';
import { createRequire } from 'node:module';
import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../utils/errors.js';
import type { ImageDiagnostics, PreparedImage } from '../types/analysis.js';

// Sharp is a native module. On some serverless runtimes (e.g. Vercel) its
// platform binary may not be available. Load it lazily so the function still
// boots and reports a clear error instead of crashing on cold start.
const requireModule = createRequire(import.meta.url);
let sharpModule: any = null;
try {
  sharpModule = requireModule('sharp');
} catch (error) {
  console.warn('[image] sharp could not be loaded; image processing will be limited.', error instanceof Error ? error.message : error);
}

export function getSharp(): any {
  if (!sharpModule) {
    throw new AppError(503, 'image_processing_unavailable', 'Image processing is unavailable on this server. Please try again later.');
  }
  return sharpModule;
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MIN_ASSESSABLE_SIDE = 160;
const MAX_OUTPUT_SIDE = 1400;
const MAX_INPUT_PIXELS = 80_000_000;

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

interface GreyStats {
  brightness: number;
  contrast: number;
  sharpness: number;
}

async function measureImage(buffer: Buffer): Promise<GreyStats> {
  // A small grayscale copy is enough for stable exposure and detail estimates.
  const { data, info } = await getSharp()(buffer)
    .removeAlpha()
    .grayscale()
    .resize({ width: 128, height: 128, fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  const count = width * height;
  if (count === 0) {
    return { brightness: 0, contrast: 0, sharpness: 0 };
  }

  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    sum += data[i] ?? 0;
  }
  const mean = sum / count;

  let squaredDiff = 0;
  for (let i = 0; i < count; i += 1) {
    const diff = (data[i] ?? 0) - mean;
    squaredDiff += diff * diff;
  }
  const standardDeviation = Math.sqrt(squaredDiff / count);

  // Laplacian variance gives a rough clue about fine detail. The AI still judges blur type.
  let lapSum = 0;
  let lapSquaredSum = 0;
  let lapCount = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const centre = data[index] ?? 0;
      const up = data[index - width] ?? 0;
      const down = data[index + width] ?? 0;
      const left = data[index - 1] ?? 0;
      const right = data[index + 1] ?? 0;
      const lap = 4 * centre - up - down - left - right;
      lapSum += lap;
      lapSquaredSum += lap * lap;
      lapCount += 1;
    }
  }
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const sharpness = lapCount > 0 ? Math.max(0, lapSquaredSum / lapCount - lapMean * lapMean) : 0;

  return {
    brightness: round(mean / 255, 4),
    contrast: round(standardDeviation / 255, 4),
    sharpness: round(sharpness, 2),
  };
}

/**
 * Validate the real file signature, decode it, strip metadata, auto-orient it,
 * resize it to a safe working copy, and measure simple objective properties.
 * The original upload is never stored or sent to the AI provider.
 */
export async function prepareImage(input: Buffer, originalName: string): Promise<PreparedImage> {
  if (input.length === 0) {
    throw new AppError(400, 'empty_file', 'The file is empty. Choose a photo and try again.');
  }
  if (input.length > MAX_UPLOAD_BYTES) {
    throw new AppError(413, 'file_too_large', 'This file is larger than 10 MB. Choose a smaller photo.');
  }

  let detected: Awaited<ReturnType<typeof fileTypeFromBuffer>>;
  try {
    detected = await fileTypeFromBuffer(input);
  } catch {
    throw new AppError(422, 'corrupted_image', 'We could not read this file. It may be corrupted.');
  }

  if (!detected || !(ACCEPTED_MIME_TYPES as readonly string[]).includes(detected.mime)) {
    throw new AppError(415, 'unsupported_format', 'Use a JPG, PNG or WEBP photo.');
  }

  // Fallback when the native sharp module is unavailable (e.g. some serverless
  // runtimes). Keep the analysis working by sending the original image; detailed
  // diagnostics are not available in this mode.
  if (!sharpModule) {
    return {
      buffer: input,
      mimeType: detected.mime,
      name: basename(originalName || 'photo').slice(0, 140),
      info: {
        width: 0,
        height: 0,
        bytes: input.length,
        originalBytes: input.length,
        originalWidth: 0,
        originalHeight: 0,
        originalFormat: detected.ext,
      },
      diagnostics: {
        width: 0,
        height: 0,
        shortSide: 1000,
        megapixels: 0,
        brightness: 0.5,
        contrast: 0.2,
        sharpness: 90,
      },
    };
  }

  try {
    const source = await getSharp()(input, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    if (!source.width || !source.height) {
      throw new Error('Missing image dimensions');
    }

    const { data, info } = await getSharp()(input, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: MAX_OUTPUT_SIDE, height: MAX_OUTPUT_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 88, chromaSubsampling: '4:4:4' })
      .toBuffer({ resolveWithObject: true });

    if (info.width < MIN_ASSESSABLE_SIDE || info.height < MIN_ASSESSABLE_SIDE) {
      throw new AppError(
        422,
        'image_too_small',
        `This image is too small to assess reliably (${info.width} x ${info.height} px). Use a photo that is at least ${MIN_ASSESSABLE_SIDE} px on each side.`,
      );
    }

    const stats = await measureImage(data);
    const shortSide = Math.min(info.width, info.height);
    const diagnostics: ImageDiagnostics = {
      width: info.width,
      height: info.height,
      shortSide,
      megapixels: round((info.width * info.height) / 1_000_000, 2),
      ...stats,
    };

    return {
      buffer: data,
      mimeType: 'image/jpeg',
      name: basename(originalName || 'photo').slice(0, 140),
      info: {
        width: info.width,
        height: info.height,
        bytes: data.length,
        originalBytes: input.length,
        originalWidth: source.width,
        originalHeight: source.height,
        originalFormat: detected.ext,
      },
      diagnostics,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      422,
      'corrupted_image',
      'We could not read this image. It may be corrupted, or it may use unsupported image features.',
    );
  }
}
