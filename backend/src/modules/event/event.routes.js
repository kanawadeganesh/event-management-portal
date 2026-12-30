import { Router } from 'express';
import { authenticate, optionalAuth } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { uploadPhotos } from '../../middlewares/upload.middleware.js';
import { asyncHandler as wrap } from '../../utils/async-handler.js';
import {
  createEventSchema,
  eventIdSchema,
  publicListSchema,
  detailSchema,
} from './event.validation.js';
import * as controller from './event.controller.js';
export const eventRoutes = Router();
/** @route POST /api/v1/events @description Create an event and photos. @access Private */
eventRoutes.post(
  '/',
  authenticate,
  uploadPhotos,
  validate(createEventSchema),
  wrap(controller.create),
);
/** @route GET /api/v1/events @description Published events. @access Public */
eventRoutes.get('/', validate(publicListSchema, 'query'), wrap(controller.list()));
/** @route GET /api/v1/events/my-events @description All owned events. @access Private */
eventRoutes.get(
  '/my-events',
  authenticate,
  validate(publicListSchema, 'query'),
  wrap(controller.list({ mine: true })),
);
/** @route GET /api/v1/events/:eventId @description Visible event details. @access Public/owner/admin */
eventRoutes.get(
  '/:eventId',
  optionalAuth,
  validate(eventIdSchema, 'params'),
  validate(detailSchema, 'query'),
  wrap(controller.get),
);
/** @route DELETE /api/v1/events/:eventId @description Soft delete an owned event. @access Private */
eventRoutes.delete(
  '/:eventId',
  authenticate,
  validate(eventIdSchema, 'params'),
  wrap(controller.remove),
);
