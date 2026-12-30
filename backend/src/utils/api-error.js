import { CODES } from '../constants/error-codes.js';
export class ApiError extends Error {
  constructor(status, message, code = CODES.VALIDATION_ERROR, errors = []) {
    super(message);
    Object.assign(this, { status, code, errors });
  }
}
