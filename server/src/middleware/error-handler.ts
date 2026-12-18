import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../utils/errors.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      response.status(413).json({
        error: { code: 'file_too_large', message: 'This file is larger than 10 MB. Choose a smaller photo.' },
      });
      return;
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      response.status(400).json({
        error: { code: 'too_many_files', message: 'Upload exactly 3 photos for a comparison.' },
      });
      return;
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      response.status(400).json({
        error: {
          code: 'unexpected_file',
          message: "Use the 'photo' field for one photo, or the 'photos' field for three photos.",
        },
      });
      return;
    }
    response.status(400).json({
      error: { code: 'upload_error', message: 'The upload could not be read. Check the files and try again.' },
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.status).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  console.error('[api] unexpected error:', error instanceof Error ? error.message : 'unknown error');
  response.status(500).json({
    error: { code: 'internal_error', message: 'Something went wrong on the server. Please try again.' },
  });
};
