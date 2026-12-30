import { CODES } from '../constants/error-codes.js';
import { ApiError } from '../utils/api-error.js';
export const requireRole = (role) => (req, res, next) =>
  req.auth?.user.role === role
    ? next()
    : next(new ApiError(403, 'Administrator access required.', CODES.FORBIDDEN));
