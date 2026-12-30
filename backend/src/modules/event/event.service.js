import { CODES } from '../../constants/error-codes.js';
import { logger } from '../../config/logger.config.js';
import * as repository from './event.repository.js';
import { get as getCategory } from '../category/category.service.js';
import { queueCleanup } from '../media/media.repository.js';
import { processCleanup } from '../media/media.service.js';
import { storage } from '../../utils/file-storage.js';
import { toPublishInstant, localTime } from '../../utils/timezone.js';
import { ApiError } from '../../utils/api-error.js';
import { pagination } from '../../utils/pagination.js';
import { ROLES } from '../../constants/roles.js';
import { EVENT_STATUS } from '../../constants/event-status.js';
export const statusOf = (event, now = new Date()) =>
  event.deletedAt
    ? EVENT_STATUS.DELETED
    : event.publishAt <= now
      ? EVENT_STATUS.PUBLISHED
      : EVENT_STATUS.WAITING;
export const canView = (event, auth) =>
  auth?.user.role === ROLES.ADMIN ||
  auth?.user.id === event.userId ||
  (!event.deletedAt && event.publishAt <= new Date());
export const serializeEvent = (event, zone = 'UTC', now = new Date()) => ({
  ...event,
  status: statusOf(event, now),
  localPublishAt: localTime(event.publishAt, zone),
  viewingTimezone: zone,
  media: event.media.map((m) => ({ ...m, url: `/api/v1/media/${m.id}` })),
});
/**
 * Create an event from an owner’s validated local schedule and content-verified images.
 * @param {object} data Validated multipart text fields, including an IANA timezone.
 * @param {Array<object>} files Bounded Multer memory-storage files.
 * @param {string} userId Authenticated owner UUID; never accepted from the request body.
 * @returns {Promise<object>} Safe event representation with UTC and local publishing times.
 * @throws {ApiError} When the category, timezone, wall time or image content is invalid.
 */
export async function create(data, files, userId) {
  const publishAt = toPublishInstant(data.publishDate, data.publishTime, data.timezone);
  await getCategory(data.categoryId);
  const types = await Promise.all(files.map((file) => storage.inspect(file)));
  const media = [];
  try {
    for (let i = 0; i < files.length; i++) media.push(await storage.write(files[i], types[i]));
    const event = await repository.createEvent(
      {
        title: data.title,
        description: data.description,
        categoryId: data.categoryId,
        timezone: data.timezone,
        publishAt,
        userId,
      },
      media,
    );
    return serializeEvent(event, data.timezone);
  } catch (error) {
    // Compensation must still work when the database itself caused creation to fail.
    const removals = await Promise.allSettled(media.map((m) => storage.remove(m.fileName)));
    const pending = media
      .filter((_, i) => removals[i].status === 'rejected')
      .map((m) => m.fileName);
    if (pending.length) {
      try {
        await queueCleanup(pending);
      } catch {
        logger.error('Failed-create cleanup could not be queued', { fileNames: pending });
      }
    }
    throw error;
  }
}
export async function list(query, { admin = false, userId } = {}) {
  const now = new Date();
  const where = {
    ...(query.search
      ? { title: { contains: query.search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } }
      : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(userId ? { userId } : {}),
  };
  if (!admin && !userId) Object.assign(where, { deletedAt: null, publishAt: { lte: now } });
  if (admin) {
    if (query.status === 'published')
      Object.assign(where, { deletedAt: null, publishAt: { lte: now } });
    if (query.status === 'waiting')
      Object.assign(where, { deletedAt: null, publishAt: { gt: now } });
    if (query.status === 'deleted') where.deletedAt = { not: null };
  }
  const [rows, total] = await repository.listEvents(where, query);
  return {
    data: rows.map((row) => serializeEvent(row, query.timezone, now)),
    pagination: pagination(query, total),
  };
}
export async function get(id, auth, timezone = 'UTC') {
  const event = await repository.findEvent(id);
  if (!event || !canView(event, auth)) throw new ApiError(404, 'Event not found.', CODES.NOT_FOUND);
  return serializeEvent(event, timezone);
}
/** Soft deletion retains media. Restoration derives visibility from publishAt without scheduled jobs. */
export async function softDelete(id, auth) {
  const event = await repository.findEvent(id);
  if (!event) throw new ApiError(404, 'Event not found.', CODES.NOT_FOUND);
  if (auth.user.role !== ROLES.ADMIN && event.userId !== auth.user.id)
    throw new ApiError(403, 'You can delete only your own events.', CODES.FORBIDDEN);
  const result = await repository.updateDeleted(
    id,
    auth.user.role === ROLES.ADMIN ? null : auth.user.id,
    new Date(),
  );
  if (!result.count) throw new ApiError(404, 'Event not found.', CODES.NOT_FOUND);
}
export async function restore(id) {
  const result = await repository.updateDeleted(id, null, null);
  if (!result.count) throw new ApiError(404, 'Event not found.', CODES.NOT_FOUND);
  return get(id, { user: { role: ROLES.ADMIN } });
}
/**
 * Permanently delete a soft-deleted event after locking its row.
 * DB deletion commits before file removal; durable jobs survive filesystem failures.
 * @param {string} id Event UUID. The caller must have administrator authorization.
 * @returns {Promise<void>}
 * @throws {ApiError} If the event is absent or has not first been soft-deleted.
 */
export async function permanentDelete(id) {
  const result = await repository.destroyEvent(id);
  if (result === 'missing') throw new ApiError(404, 'Event not found.', CODES.NOT_FOUND);
  if (result === 'active')
    throw new ApiError(
      409,
      'Soft-delete the event before permanently deleting it.',
      CODES.CONFLICT,
    );
  await processCleanup();
}
