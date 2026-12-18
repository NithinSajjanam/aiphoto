import type {
  BatchResult,
  HealthResponse,
  PhotoAnalysis,
  PrecheckResult,
  QuickFixPreview,
} from '../types/analysis';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } };
    if (body.error?.message) {
      return new ApiError(body.error.code ?? 'request_failed', body.error.message, response.status);
    }
  } catch {
    // The body was not JSON. Fall through to a status-based message.
  }

  if (response.status === 413) {
    return new ApiError('file_too_large', 'This file is larger than 10 MB. Choose a smaller photo.', response.status);
  }
  return new ApiError(
    'request_failed',
    'The server could not complete the request. Please try again.',
    response.status,
  );
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new ApiError(
      'network_error',
      'Cannot reach the analysis server. Check that the API is running, then try again.',
      0,
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('invalid_response', 'The server sent an unreadable response. Please try again.', response.status);
  }
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export async function analyzePhoto(file: File): Promise<PhotoAnalysis> {
  const form = new FormData();
  form.append('photo', file, file.name);
  const result = await request<{ analysis: PhotoAnalysis }>('/analyze', { method: 'POST', body: form });
  return result.analysis;
}

export async function precheckPhoto(file: File): Promise<PrecheckResult> {
  const form = new FormData();
  form.append('photo', file, file.name);
  const result = await request<{ precheck: PrecheckResult }>('/precheck', { method: 'POST', body: form });
  return result.precheck;
}

export async function createQuickFix(file: File): Promise<QuickFixPreview> {
  const form = new FormData();
  form.append('photo', file, file.name);
  const result = await request<{ preview: QuickFixPreview }>('/quick-fix', { method: 'POST', body: form });
  return result.preview;
}

export function comparePhotos(files: [File, File, File]): Promise<BatchResult> {
  const form = new FormData();
  for (const file of files) {
    form.append('photos', file, file.name);
  }
  return request<BatchResult>('/analyze/batch', { method: 'POST', body: form });
}
