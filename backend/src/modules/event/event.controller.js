import * as service from './event.service.js';
import { respond } from '../../utils/api-response.js';
export const create = async (req, res) =>
  respond(
    res,
    await service.create(req.validated.body, req.files || [], req.auth.user.id),
    'Event created successfully.',
    201,
  );
export const list = (options) => async (req, res) => {
  const result = await service.list(req.validated.query, {
    ...options,
    ...(options?.mine ? { userId: req.auth.user.id } : {}),
  });
  respond(res, result.data, 'Events fetched successfully.', 200, result.pagination);
};
export const get = async (req, res) =>
  respond(
    res,
    await service.get(req.validated.params.eventId, req.auth, req.validated.query.timezone),
  );
export const remove = async (req, res) => {
  await service.softDelete(req.validated.params.eventId, req.auth);
  respond(res, null, 'Event deleted successfully.');
};
export const restore = async (req, res) =>
  respond(res, await service.restore(req.validated.params.eventId), 'Event restored successfully.');
export const permanent = async (req, res) => {
  await service.permanentDelete(req.validated.params.eventId);
  respond(res, null, 'Event permanently deleted.');
};
