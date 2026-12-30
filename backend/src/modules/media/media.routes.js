import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { asyncHandler as wrap } from '../../utils/async-handler.js';
import { stream } from './media.controller.js';
export const mediaRoutes = Router();
/** @route GET /api/v1/media/:mediaId @description Visibility-protected image. @access Public/owner/admin */
mediaRoutes.get(
  '/:mediaId',
  optionalAuth,
  validate(z.object({ mediaId: z.string().uuid() }), 'params'),
  wrap(stream),
);
