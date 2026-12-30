import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/role.middleware.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { asyncHandler as wrap } from '../../utils/async-handler.js';
import { ROLES } from '../../constants/roles.js';
import { eventIdSchema, adminListSchema, detailSchema } from '../event/event.validation.js';
import { categorySchema, categoryIdSchema } from '../category/category.validation.js';
import * as events from '../event/event.controller.js';
import * as categories from '../category/category.controller.js';
import * as admin from './admin.controller.js';
export const adminRoutes = Router();
adminRoutes.use(authenticate, requireRole(ROLES.ADMIN));
/** @route GET /api/v1/admin/events @description Filter all events. @access Admin */
adminRoutes.get('/events', validate(adminListSchema, 'query'), wrap(events.list({ admin: true })));
/** @route GET /api/v1/admin/events/:eventId @description Event details including hidden events. @access Admin */
adminRoutes.get(
  '/events/:eventId',
  validate(eventIdSchema, 'params'),
  validate(detailSchema, 'query'),
  wrap(events.get),
);
/** @route DELETE /api/v1/admin/events/:eventId @description Soft delete. @access Admin */
adminRoutes.delete('/events/:eventId', validate(eventIdSchema, 'params'), wrap(events.remove));
/** @route DELETE /api/v1/admin/events/:eventId/permanent @description Permanent deletion and durable cleanup. @access Admin */
adminRoutes.delete(
  '/events/:eventId/permanent',
  validate(eventIdSchema, 'params'),
  wrap(events.permanent),
);
/** @route PATCH /api/v1/admin/events/:eventId/restore @description Restore event. @access Admin */
adminRoutes.patch(
  '/events/:eventId/restore',
  validate(eventIdSchema, 'params'),
  wrap(events.restore),
);
/** @route POST /api/v1/admin/categories @description Create a root or nested category. @access Admin */
adminRoutes.post('/categories', validate(categorySchema), wrap(categories.create));
/** @route GET /api/v1/admin/categories @description Category tree. @access Admin */
adminRoutes.get('/categories', wrap(categories.list));
/** @route GET /api/v1/admin/categories/:categoryId @description Category details. @access Admin */
adminRoutes.get(
  '/categories/:categoryId',
  validate(categoryIdSchema, 'params'),
  wrap(categories.get),
);
/** @route GET /api/v1/admin/dashboard/stats @description Counts and recent events. @access Admin */
adminRoutes.get('/dashboard/stats', validate(detailSchema, 'query'), wrap(admin.stats));
