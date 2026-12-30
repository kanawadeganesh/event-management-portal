import { CODES } from '../../constants/error-codes.js';
import { ApiError } from '../../utils/api-error.js';
import { storage } from '../../utils/file-storage.js';
import { logger } from '../../config/logger.config.js';
import * as repository from './media.repository.js';
import { canView } from '../event/event.service.js';
export async function get(id, auth) {
  const media = await repository.getMedia(id);
  if (!media || !canView(media.event, auth))
    throw new ApiError(404, 'Media not found.', CODES.NOT_FOUND);
  return media;
}
/** Durable cleanup jobs survive restarts; ENOENT is an idempotent successful removal. */
export async function processCleanup() {
  for (const job of await repository.pendingCleanup()) {
    try {
      await storage.remove(job.fileName);
      await repository.completeCleanup(job.id);
    } catch {
      await repository.failedCleanup(job.id);
      logger.error('Media cleanup failed; retained for retry', { cleanupId: job.id });
    }
  }
}
