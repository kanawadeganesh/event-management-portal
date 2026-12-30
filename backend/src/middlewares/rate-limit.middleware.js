import { CODES } from '../constants/error-codes.js';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.config.js';
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.LOGIN_RATE_LIMIT,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Try again later.',
    code: CODES.RATE_LIMITED,
    errors: [],
  },
});
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests.', code: CODES.RATE_LIMITED, errors: [] },
});
