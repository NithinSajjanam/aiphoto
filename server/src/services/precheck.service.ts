import { randomUUID } from 'node:crypto';
import { prepareImage } from './image.service.js';
import type { ImageDiagnostics } from '../types/analysis.js';

export type PrecheckStatus = 'pass' | 'warn' | 'fix';
export type PrecheckCheckId = 'resolution' | 'exposure' | 'contrast' | 'detail' | 'framing';

export interface PrecheckCheck {
  id: PrecheckCheckId;
  label: string;
  status: PrecheckStatus;
  value: string;
  headline: string;
  detail: string;
  tip: string | null;
}

export interface PrecheckResult {
  id: string;
  createdAt: string;
  image: {
    name: string;
    width: number;
    height: number;
    bytes: number;
    format: string;
    megapixels: number;
  };
  orientation: 'portrait' | 'square' | 'landscape';
  readiness: number;
  readinessLabel: string;
  summary: string;
  counts: { pass: number; warn: number; fix: number };
  checks: PrecheckCheck[];
}

function resolutionCheck(width: number, height: number): PrecheckCheck {
  const shortSide = Math.min(width, height);
  const value = `${width} × ${height} px`;
  if (shortSide >= 1000) {
    return {
      id: 'resolution',
      label: 'Resolution',
      status: 'pass',
      value,
      headline: 'Plenty of pixels to work with.',
      detail: 'The shorter side is at least 1000 px, which stays crisp on a phone screen.',
      tip: null,
    };
  }
  if (shortSide >= 640) {
    return {
      id: 'resolution',
      label: 'Resolution',
      status: 'warn',
      value,
      headline: 'Usable, but a little small.',
      detail: 'The shorter side is below 1000 px, so fine detail can look soft after the app compresses it.',
      tip: 'Use the original camera file, or export the photo at 1000 px or more on the shorter side.',
    };
  }
  return {
    id: 'resolution',
    label: 'Resolution',
    status: 'fix',
    value,
    headline: 'Too small for a crisp profile picture.',
    detail: 'The shorter side is below 640 px. Apps enlarge small photos, which makes them look blurry.',
    tip: 'Use the original photo instead of a screenshot or a sent copy. Aim for 1000 px or more on the shorter side.',
  };
}

function exposureCheck(brightness: number): PrecheckCheck {
  const value = `Mean brightness ${(brightness * 100).toFixed(0)} / 100`;
  if (brightness >= 0.25 && brightness <= 0.75) {
    return {
      id: 'exposure',
      label: 'Exposure',
      status: 'pass',
      value,
      headline: 'Brightness is in a comfortable range.',
      detail: 'The measured average light level sits between 25 and 75 out of 100, leaving room for both shadows and highlights.',
      tip: null,
    };
  }
  if (brightness >= 0.15 && brightness <= 0.85) {
    const dark = brightness < 0.25;
    return {
      id: 'exposure',
      label: 'Exposure',
      status: 'warn',
      value,
      headline: dark ? 'A little dark overall.' : 'A little bright overall.',
      detail: dark
        ? 'The average light level is low, so shadow detail may be hard to see on a small screen.'
        : 'The average light level is high, so bright areas may lose detail.',
      tip: dark
        ? 'Face a window or a lamp, and avoid standing with the light behind you.'
        : 'Step out of direct sun, or turn off the flash and use soft shade instead.',
    };
  }
  const dark = brightness < 0.15;
  return {
    id: 'exposure',
    label: 'Exposure',
    status: 'fix',
    value,
    headline: dark ? 'Heavily underexposed.' : 'Heavily overexposed.',
    detail: dark
      ? 'The photo is very dark on average. Much of the frame is close to black.'
      : 'The photo is very bright on average. Much of the frame is close to white.',
    tip: dark
      ? 'Take the photo again in better light, with the light source in front of you.'
      : 'Take the photo again away from strong direct light or flash.',
  };
}

function contrastCheck(contrast: number): PrecheckCheck {
  const value = `Contrast ${(contrast * 100).toFixed(0)} / 100`;
  if (contrast >= 0.14) {
    return {
      id: 'contrast',
      label: 'Contrast',
      status: 'pass',
      value,
      headline: 'Good separation between light and dark.',
      detail: 'The tonal range is wide enough for shapes and depth to read clearly.',
      tip: null,
    };
  }
  if (contrast >= 0.08) {
    return {
      id: 'contrast',
      label: 'Contrast',
      status: 'warn',
      value,
      headline: 'A slightly flat tonal range.',
      detail: 'The difference between the lightest and darkest areas is small, which can make the photo feel muted.',
      tip: 'Add gentle contrast in your phone editor, or shoot in light that comes from one side.',
    };
  }
  return {
    id: 'contrast',
    label: 'Contrast',
    status: 'fix',
    value,
    headline: 'Very flat or hazy tonal range.',
    detail: 'There is little difference between light and dark areas, so the subject may blend into the background.',
    tip: 'Avoid strong haze, heavy filters and washed-out light. Retake with clear side lighting.',
  };
}

function detailCheck(sharpness: number): PrecheckCheck {
  const value = `Detail index ${Math.round(sharpness)}`;
  if (sharpness >= 90) {
    return {
      id: 'detail',
      label: 'Detail & focus',
      status: 'pass',
      value,
      headline: 'Edges look clear.',
      detail: 'A measured edge-clarity check on a small copy of the photo found enough fine detail.',
      tip: null,
    };
  }
  if (sharpness >= 35) {
    return {
      id: 'detail',
      label: 'Detail & focus',
      status: 'warn',
      value,
      headline: 'Some fine detail is soft.',
      detail: 'The measured edge clarity is low to moderate. This check cannot tell motion blur from soft focus or noise.',
      tip: 'Hold the phone with both hands, tap the screen to focus, and clean the lens before you shoot.',
    };
  }
  return {
    id: 'detail',
    label: 'Detail & focus',
    status: 'fix',
    value,
    headline: 'The photo looks soft or low in detail.',
    detail: 'The measured edge clarity is very low. The image may be out of focus, blurred by movement, or heavily compressed.',
    tip: 'Retake the photo in good light, keep the phone steady, and avoid zooming in digitally.',
  };
}

function framingCheck(width: number, height: number): { check: PrecheckCheck; orientation: PrecheckResult['orientation'] } {
  const aspect = width / height;
  const orientation: PrecheckResult['orientation'] = aspect > 1.05 ? 'landscape' : aspect < 0.95 ? 'portrait' : 'square';
  const value = `${orientation[0]!.toUpperCase()}${orientation.slice(1)} · ratio ${aspect.toFixed(2)}`;
  if (aspect >= 0.7 && aspect <= 1.05) {
    return {
      orientation,
      check: {
        id: 'framing',
        label: 'Framing & crop',
        status: 'pass',
        value,
        headline: 'The shape suits a profile crop.',
        detail: 'Portrait and square shapes keep more of the photo inside the crops that dating apps use.',
        tip: null,
      },
    };
  }
  if (aspect >= 0.6 && aspect <= 1.35) {
    return {
      orientation,
      check: {
        id: 'framing',
        label: 'Framing & crop',
        status: 'warn',
        value,
        headline: aspect < 0.6 ? 'A tall, narrow shape.' : 'An off-profile shape.',
        detail:
          aspect < 0.7
            ? 'A tall photo leaves side space empty, and a profile crop may cut the top or bottom.'
            : 'A wider photo is often cropped at the sides in a portrait profile card.',
        tip: 'Crop to 4:5 (for example 1080 × 1350 px) with the subject near the centre.',
      },
    };
  }
  return {
    orientation,
    check: {
      id: 'framing',
      label: 'Framing & crop',
      status: 'fix',
      value,
      headline: aspect < 0.6 ? 'Very tall or panoramic shape.' : 'Landscape shape crops poorly.',
      detail:
        aspect < 0.6
          ? 'The photo is much taller than it is wide. A profile card will show large empty bands.'
          : 'The photo is much wider than it is tall. A portrait profile card keeps only a narrow centre slice.',
      tip: 'Crop to a 4:5 portrait with the subject near the centre, or retake the photo in portrait mode.',
    },
  };
}

function statusScore(status: PrecheckStatus): number {
  if (status === 'fix') return -20;
  if (status === 'warn') return -8;
  return 0;
}

/**
 * Run objective technical checks on a photo. This does not use AI and does not
 * judge the person or produce a presentation rating. It only measures the file.
 */
export async function runPrecheck(input: Buffer, originalName: string): Promise<PrecheckResult> {
  const prepared = await prepareImage(input, originalName);
  const { originalWidth, originalHeight, originalBytes, originalFormat } = prepared.info;
  const diagnostics: ImageDiagnostics = prepared.diagnostics;

  const framing = framingCheck(originalWidth, originalHeight);
  const checks: PrecheckCheck[] = [
    resolutionCheck(originalWidth, originalHeight),
    exposureCheck(diagnostics.brightness),
    contrastCheck(diagnostics.contrast),
    detailCheck(diagnostics.sharpness),
    framing.check,
  ];

  const counts = { pass: 0, warn: 0, fix: 0 };
  for (const check of checks) {
    counts[check.status] += 1;
  }
  const readiness = Math.max(0, Math.min(100, 100 + checks.reduce((sum, check) => sum + statusScore(check.status), 0)));

  let readinessLabel: string;
  let summary: string;
  if (counts.fix > 0) {
    readinessLabel = 'Retake or crop first';
    summary = `${counts.fix} ${counts.fix === 1 ? 'issue needs' : 'issues need'} fixing before you post. Your phone can retake or crop this photo and fix every item below.`;
  } else if (counts.warn > 0) {
    readinessLabel = 'Almost post-ready';
    summary = `${counts.warn} small ${counts.warn === 1 ? 'improvement would' : 'improvements would'} help. The file is usable now; the tips below are quick wins.`;
  } else {
    readinessLabel = 'Frame-ready';
    summary = 'All five objective checks pass. The photo is technically ready to upload; run the AI analysis for the full photo-presentation review.';
  }

  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    image: {
      name: prepared.name,
      width: originalWidth,
      height: originalHeight,
      bytes: originalBytes,
      format: originalFormat.toUpperCase(),
      megapixels: Math.round((originalWidth * originalHeight) / 100_000) / 10,
    },
    orientation: framing.orientation,
    readiness,
    readinessLabel,
    summary,
    counts,
    checks,
  };
}
