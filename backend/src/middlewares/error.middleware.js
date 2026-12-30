import { CODES } from '../constants/error-codes.js';
import multer from 'multer';
import { ZodError } from 'zod';
import { ApiError } from '../utils/api-error.js';
import { logger } from '../config/logger.config.js';
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError)
    err = new ApiError(
      422,
      'Validation failed.',
      CODES.VALIDATION_ERROR,
      err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    );
  if (err instanceof multer.MulterError)
    err = new ApiError(
      err.code === 'LIMIT_FILE_SIZE' ? 413 : 422,
      'Upload exceeds file size, field, or count limits.',
      CODES.INVALID_FILE,
    );
  if (err.code === 'P2002')
    err = new ApiError(409, 'A record with that name already exists.', CODES.CONFLICT);
  if (err.code === 'P2003')
    err = new ApiError(409, 'A referenced record no longer exists.', CODES.CONFLICT);
  if (err.code === 'P2025') err = new ApiError(404, 'Resource not found.', CODES.NOT_FOUND);
  if (err.type === 'entity.too.large') err = new ApiError(413, 'Request body too large.');
  if (err.type === 'entity.parse.failed') err = new ApiError(400, 'Malformed JSON request.');
  const known = err instanceof ApiError;
  if (!known)
    logger.error('Unexpected request failure', {
      requestId: req.id,
      method: req.method,
      path: req.path,
      errorName: err.name,
      errorCode: err.code,
    });
  res.status(known ? err.status : 500).json({
    success: false,
    message: known ? err.message : 'An unexpected error occurred.',
    code: known ? err.code : CODES.INTERNAL_ERROR,
    errors: known ? err.errors : [],
    requestId: req.id,
  });
}
