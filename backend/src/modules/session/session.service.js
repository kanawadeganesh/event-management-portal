import { CODES } from '../../constants/error-codes.js';
import { MESSAGES } from '../../constants/messages.js';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.config.js';
import { ApiError } from '../../utils/api-error.js';
import { findSession } from './session.repository.js';
/** HTTP and Socket.IO share the same persisted-session verification. */
export async function verifySession(token) {
  if (!token) throw new ApiError(401, 'Authentication required.', CODES.UNAUTHORIZED);
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'event-portal',
      audience: 'event-portal-client',
    });
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in.', CODES.SESSION_EXPIRED);
  }
  if (!payload || typeof payload.sub !== 'string' || typeof payload.sid !== 'string')
    throw new ApiError(401, 'Invalid session.', CODES.UNAUTHORIZED);
  const session = await findSession(payload.sid);
  if (!session || session.userId !== payload.sub)
    throw new ApiError(401, MESSAGES.SESSION_REVOKED, CODES.SESSION_REVOKED);
  if (session.expiresAt <= new Date())
    throw new ApiError(401, 'Your session has expired.', CODES.SESSION_EXPIRED);
  return { sessionId: session.id, expiresAt: session.expiresAt, user: session.user };
}
