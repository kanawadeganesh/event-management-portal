import { CODES } from '../../constants/error-codes.js';
import { ApiError } from '../../utils/api-error.js';
import { storage } from '../../utils/file-storage.js';
import * as service from './media.service.js';
export async function stream(req, res, next) {
  const media = await service.get(req.validated.params.mediaId, req.auth);
  res.set({
    'Content-Type': media.mimeType,
    'Cache-Control': 'private, no-store',
    'Content-Disposition': 'inline',
    'X-Content-Type-Options': 'nosniff',
  });
  res.sendFile(storage.resolve(media.fileName), (error) => {
    if (error) {
      if (error.code === 'ENOENT' && !res.headersSent)
        next(new ApiError(404, 'Media file unavailable.', CODES.NOT_FOUND));
      else next(error);
    }
  });
}
