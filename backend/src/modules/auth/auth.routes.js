import { Router } from 'express';
import { asyncHandler as wrap } from '../../utils/async-handler.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { loginLimiter } from '../../middlewares/rate-limit.middleware.js';
import { loginSchema } from './auth.validation.js';
import * as controller from './auth.controller.js';
export const authRoutes = Router();
/** @route POST /api/v1/auth/login @description Login and rotate session. @access Public */
authRoutes.post('/login', loginLimiter, validate(loginSchema), wrap(controller.login));
/** @route POST /api/v1/auth/logout @description Revoke this session. @access Private */
authRoutes.post('/logout', authenticate, wrap(controller.logout));
/** @route GET /api/v1/auth/me @description Current user. @access Private */
authRoutes.get('/me', authenticate, controller.me);
