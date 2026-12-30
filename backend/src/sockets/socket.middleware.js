import cookieParser from 'cookie-parser';
import { ApiError } from '../utils/api-error.js';
import { verifySession } from '../modules/session/session.service.js';
export async function socketAuth(socket, next) {
  try {
    const cookies = await new Promise((resolve) =>
      cookieParser()(socket.request, {}, () => resolve(socket.request.cookies)),
    );
    socket.data.auth = await verifySession(socket.handshake.auth?.token || cookies?.portal_session);
    next();
  } catch (error) {
    if (!(error instanceof ApiError)) return next(new Error('Session verification unavailable.'));
    const failure = new Error(error.message);
    failure.data = { code: error.code };
    next(failure);
  }
}
