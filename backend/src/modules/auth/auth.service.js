import { CODES } from '../../constants/error-codes.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.config.js';
import { logger } from '../../config/logger.config.js';
import { MESSAGES } from '../../constants/messages.js';
import { ApiError } from '../../utils/api-error.js';
import { findByUsername } from './auth.repository.js';
import { replaceSession, deleteSession } from '../session/session.repository.js';
import { revokeSession } from '../../sockets/socket.server.js';
const dummyHash = await bcrypt.hash(randomUUID(), 12);
/**
 * Authenticate credentials and atomically rotate the only active session.
 * @param {{username:string,password:string}} credentials Validated login credentials.
 * @returns {Promise<object>} Safe user, signed token and expiry for the controller.
 * @throws {ApiError} Generic 401 for every invalid username/password combination.
 */
export async function login({ username, password }) {
  const user = await findByUsername(username);
  const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches) throw new ApiError(401, MESSAGES.INVALID_CREDENTIALS, CODES.UNAUTHORIZED);
  const id = randomUUID(),
    expiresAt = new Date(Date.now() + env.JWT_TTL_SECONDS * 1000);
  const previous = await replaceSession(user.id, id, expiresAt);
  if (previous) {
    revokeSession(previous);
    logger.info('Session invalidated', { userId: user.id });
  }
  const token = jwt.sign({ sid: id }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_TTL_SECONDS,
    algorithm: 'HS256',
    issuer: 'event-portal',
    audience: 'event-portal-client',
  });
  return {
    token,
    expiresAt,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  };
}
export async function logout(auth) {
  await deleteSession(auth.sessionId, auth.user.id);
  revokeSession(auth.sessionId, 'You have signed out.', false);
}
