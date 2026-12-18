import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type RequestHandler } from 'express';
import multer from 'multer';
import type { VisionProvider } from './ai/types.js';
import { FACTORS } from './data/factors.js';
import { ENGINE_VERSION } from './services/scoring.service.js';
import { MAX_UPLOAD_BYTES } from './services/image.service.js';
import { createAnalysisService } from './services/analysis.service.js';
import { rankAnalyses } from './services/comparison.service.js';
import { runPrecheck } from './services/precheck.service.js';
import { buildQuickFix } from './services/quick-fix.service.js';
import type { BatchItem, BatchItemSuccess, BatchResult } from './types/analysis.js';
import { AppError, ConfigurationError, toAppError } from './utils/errors.js';
import { errorHandler } from './middleware/error-handler.js';

export interface AppDependencies {
  provider: VisionProvider | null;
  aiIssue?: string | null;
}

export function createApp(dependencies: AppDependencies) {
  const app = express();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
      files: 3,
      fields: 5,
    },
  });
  const analysisService = createAnalysisService(dependencies.provider, dependencies.aiIssue);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_request, response) => {
    response.json({
      status: 'ok',
      aiConfigured: Boolean(dependencies.provider),
      provider: dependencies.provider?.id ?? null,
      model: dependencies.provider?.model ?? null,
      setupMessage: dependencies.provider ? null : (dependencies.aiIssue ?? 'Add an AI provider key to .env and restart the server.'),
      engineVersion: ENGINE_VERSION,
      factors: FACTORS,
    });
  });

  // Objective checks and the quick-fix preview measure the file only. They need no AI key.
  app.post('/api/precheck', upload.single('photo'), async (request, response) => {
    if (!request.file) {
      throw new AppError(400, 'photo_required', 'Choose a photo to check.');
    }
    const precheck = await runPrecheck(request.file.buffer, request.file.originalname);
    response.json({ precheck });
  });

  app.post('/api/quick-fix', upload.single('photo'), async (request, response) => {
    if (!request.file) {
      throw new AppError(400, 'photo_required', 'Choose a photo to preview a fix.');
    }
    const preview = await buildQuickFix(request.file.buffer, request.file.originalname);
    response.json({ preview });
  });

  // Fail fast when no AI key is set. Do not read or process an upload we cannot analyze.
  const requireAI: RequestHandler = (_request, _response, next) => {
    if (!dependencies.provider) {
      next(new ConfigurationError(dependencies.aiIssue ?? undefined));
      return;
    }
    next();
  };

  app.post('/api/analyze', requireAI, upload.single('photo'), async (request, response) => {
    if (!request.file) {
      throw new AppError(400, 'photo_required', 'Choose a photo to analyze.');
    }
    const analysis = await analysisService.analyzePhoto(request.file.buffer, request.file.originalname);
    response.json({ analysis });
  });

  app.post('/api/analyze/batch', requireAI, upload.array('photos', 3), async (request, response) => {
    const files = Array.isArray(request.files) ? request.files : [];
    if (files.length !== 3) {
      throw new AppError(400, 'three_photos_required', 'Upload exactly 3 photos to compare them.');
    }

    const items: BatchItem[] = await Promise.all(
      files.map(async (file, index): Promise<BatchItem> => {
        try {
          const analysis = await analysisService.analyzePhoto(file.buffer, file.originalname);
          return { index, ok: true, analysis };
        } catch (error) {
          const appError = toAppError(error);
          if (appError.status >= 500 && appError.code === 'internal_error') {
            console.error(`[batch] photo ${index + 1} failed unexpectedly`);
          }
          return { index, ok: false, error: { code: appError.code, message: appError.message } };
        }
      }),
    );

    const rankingInputs = items
      .filter((item): item is BatchItemSuccess => item.ok)
      .map((item) => ({ originalIndex: item.index, analysis: item.analysis }));
    const { ranking, summary } = rankAnalyses(rankingInputs);

    const result: BatchResult = { items, ranking, summary };
    response.json(result);
  });

  app.use('/api', (_request, _response, next) => {
    next(new AppError(404, 'not_found', 'API route not found.'));
  });

  // In production the built client is served by this same process.
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  const indexHtml = `${clientDist}/index.html`;
  if (existsSync(indexHtml)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api(?:\/|$)).*/, (_request, response) => {
      response.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}
