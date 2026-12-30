import multer from 'multer';
import { ApiError } from '../utils/api-error.js';
// Memory storage bounds each file; the service validates signatures before anything is persisted.
const parsePhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10, fields: 6, fieldSize: 40000, parts: 16 },
}).array('photos', 10);

export function uploadPhotos(req, res, next) {
  parsePhotos(req, res, (error) => {
    if (
      error &&
      /^(Multipart: |Malformed part header|Unexpected end of (form|file))/.test(error.message)
    )
      return next(new ApiError(400, 'Malformed multipart request.'));
    next(error);
  });
}
