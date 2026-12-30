import { CODES } from '../constants/error-codes.js';
import { ApiError } from '../utils/api-error.js';
export const notFound = (req, res, next) =>
  next(new ApiError(404, 'Route not found.', CODES.NOT_FOUND));
