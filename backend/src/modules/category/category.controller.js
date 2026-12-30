import * as service from './category.service.js';
import { respond } from '../../utils/api-response.js';
export const list = async (req, res) =>
  respond(res, await service.list(), 'Categories fetched successfully.');
export const get = async (req, res) =>
  respond(res, await service.get(req.validated.params.categoryId));
export const create = async (req, res) =>
  respond(res, await service.create(req.validated.body), 'Category created successfully.', 201);
