import { CODES } from '../constants/error-codes.js';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env.config.js';
import { ApiError } from './api-error.js';
export const storageRoot = path.resolve(env.UPLOAD_DIR);
const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const storage = {
  resolve(name) {
    if (path.basename(name) !== name || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name))
      throw new ApiError(400, 'Invalid storage key.');
    return path.join(storageRoot, name);
  },
  async inspect(file) {
    let type;
    try {
      type = await fileTypeFromBuffer(file.buffer);
    } catch {
      throw new ApiError(415, 'Invalid or truncated image content.', CODES.INVALID_FILE);
    }
    if (!type || !types[type.mime])
      throw new ApiError(
        415,
        'Only JPEG, PNG and WebP image content is accepted.',
        CODES.INVALID_FILE,
      );
    return type;
  },
  async write(file, type) {
    await fs.mkdir(storageRoot, { recursive: true });
    const fileName = `${randomUUID()}.${types[type.mime]}`;
    await fs.writeFile(this.resolve(fileName), file.buffer, { flag: 'wx', mode: 0o600 });
    return {
      fileName,
      filePath: fileName,
      originalName: path.basename(file.originalname).slice(0, 255),
      mimeType: type.mime,
      fileSize: file.size,
    };
  },
  async remove(name) {
    try {
      await fs.unlink(this.resolve(name));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  },
};
