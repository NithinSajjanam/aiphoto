import { randomUUID } from 'node:crypto';
import type { VisionProvider } from '../ai/types.js';
import type { PhotoAnalysis } from '../types/analysis.js';
import { ConfigurationError } from '../utils/errors.js';
import { prepareImage } from './image.service.js';
import { buildPhotoAnalysis } from './scoring.service.js';
import { getValidatedObservations } from './vision.service.js';

export interface AnalysisService {
  analyzePhoto(buffer: Buffer, originalName: string): Promise<PhotoAnalysis>;
}

export function createAnalysisService(provider: VisionProvider | null, setupIssue?: string | null): AnalysisService {
  return {
    async analyzePhoto(buffer: Buffer, originalName: string): Promise<PhotoAnalysis> {
      if (!provider) {
        throw new ConfigurationError(setupIssue ?? undefined);
      }

      const prepared = await prepareImage(buffer, originalName);
      const vision = await getValidatedObservations(provider, prepared);
      const analysis = buildPhotoAnalysis(vision.observations, prepared.diagnostics, {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        providerLabel: `${provider.label} · ${provider.model}`,
        imageName: prepared.name,
        imageBytes: prepared.info.bytes,
      });

      return analysis;
    },
  };
}
