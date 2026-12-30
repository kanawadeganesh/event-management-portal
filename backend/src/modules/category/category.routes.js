import { Router } from 'express';
import { asyncHandler as wrap } from '../../utils/async-handler.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { categoryIdSchema } from './category.validation.js';
import * as controller from './category.controller.js';
export const categoryRoutes = Router();
/** @route GET /api/v1/categories @description Category tree. @access Public */
categoryRoutes.get('/', wrap(controller.list));
/** @route GET /api/v1/categories/:categoryId @description Category details. @access Public */
categoryRoutes.get('/:categoryId', validate(categoryIdSchema, 'params'), wrap(controller.get));
