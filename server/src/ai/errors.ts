import { AppError } from '../utils/errors.js';

export class AIProviderError extends AppError {
  constructor(status: number, code: string, message: string) {
    super(status, code, message);
    this.name = 'AIProviderError';
  }
}
