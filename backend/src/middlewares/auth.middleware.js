import { CODES } from '../constants/error-codes.js';
import { verifySession } from '../modules/session/session.service.js';
import { ApiError } from '../utils/api-error.js';
export const tokenFromRequest = (req) =>
  req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : req.cookies?.portal_session;
export async function authenticate(req, res, next) {
  try {
    req.auth = await verifySession(tokenFromRequest(req));
    next();
  } catch (e) {
    next(e);
  }
}
export async function optionalAuth(req, res, next) {
  const token = tokenFromRequest(req);
  if (!token) return next();
  try {
    req.auth = await verifySession(token);
  } catch (error) {
    // Browsers keep revoked HttpOnly cookies. Public reads still use anonymous visibility.
    if (req.headers.authorization || error.status !== 401) return next(error);
  }
  return next();
}
/** Browser writes require a trusted Origin AND a custom header (CORS preflight); bearer clients are exempt. */
export const csrfProtection = (origins) => (req, res, next) => {
  if (
    ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ||
    req.headers.authorization?.startsWith('Bearer ')
  )
    return next();
  const origin = req.headers.origin;
  if (origin && (!origins.includes(origin) || req.headers['x-csrf-protection'] !== '1'))
    return next(new ApiError(403, 'Request origin verification failed.', CODES.FORBIDDEN));
  if (req.cookies?.portal_session && (!origin || req.headers['x-csrf-protection'] !== '1'))
    return next(new ApiError(403, 'CSRF protection header and Origin required.', CODES.FORBIDDEN));
  next();
};
