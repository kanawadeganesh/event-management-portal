import { CODES } from '../constants/error-codes.js';
import { Server } from 'socket.io';
import { env } from '../config/env.config.js';
import { MESSAGES } from '../constants/messages.js';
import { socketAuth } from './socket.middleware.js';
let io;
export const sessionRoom = (id) => `session:${id}`;
export function revokeSession(id, message = MESSAGES.SESSION_REVOKED, notify = true) {
  if (!io) return;
  if (notify)
    io.to(sessionRoom(id)).emit('session:revoked', { code: CODES.SESSION_REVOKED, message });
  io.in(sessionRoom(id)).disconnectSockets(true);
}
export function initializeSockets(server) {
  io = new Server(server, {
    cors: { origin: env.origins, credentials: true },
    maxHttpBufferSize: 16384,
    allowRequest: (req, callback) =>
      callback(null, !req.headers.origin || env.origins.includes(req.headers.origin)),
  });
  io.use(socketAuth);
  io.on('connection', async (socket) => {
    const auth = socket.data.auth;
    // Join first, then re-check DB to close the handshake-vs-login revocation race.
    await socket.join(sessionRoom(auth.sessionId));
    try {
      const { findSession } = await import('../modules/session/session.repository.js');
      const session = await findSession(auth.sessionId);
      if (!session || session.expiresAt <= new Date()) return revokeSession(auth.sessionId);
    } catch {
      return socket.disconnect(true);
    }
    const timer = setTimeout(
      () => revokeSession(auth.sessionId, 'Your session has expired.'),
      Math.max(0, auth.expiresAt - Date.now()),
    );
    timer.unref();
    socket.once('disconnect', () => clearTimeout(timer));
  });
  return io;
}
