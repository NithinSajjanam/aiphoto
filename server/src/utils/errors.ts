export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ConfigurationError extends AppError {
  constructor(message = 'The AI provider is not configured on the server. Add an API key to the .env file and restart.') {
    super(503, 'ai_not_configured', message);
    this.name = 'ConfigurationError';
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  return new AppError(500, 'internal_error', 'Something went wrong on the server. Please try again.');
}
