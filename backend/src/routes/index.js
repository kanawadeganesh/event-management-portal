import { Router } from 'express';
import { db } from '../config/database.config.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { eventRoutes } from '../modules/event/event.routes.js';
import { categoryRoutes } from '../modules/category/category.routes.js';
import { adminRoutes } from '../modules/admin/admin.routes.js';
import { mediaRoutes } from '../modules/media/media.routes.js';
import { asyncHandler as wrap } from '../utils/async-handler.js';
import { respond } from '../utils/api-response.js';
export const routes = Router();
routes.use('/auth', authRoutes);
routes.use('/events', eventRoutes);
routes.use('/categories', categoryRoutes);
routes.use('/admin', adminRoutes);
routes.use('/media', mediaRoutes);
/** @route GET /api/v1/health @description Database readiness. @access Public */
routes.get(
  '/health',
  wrap(async (req, res) => {
    await db.$queryRaw`SELECT 1`;
    respond(res, { status: 'ok' });
  }),
);
