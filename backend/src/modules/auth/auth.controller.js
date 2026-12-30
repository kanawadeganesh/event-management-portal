import { env } from '../../config/env.config.js';
import { respond } from '../../utils/api-response.js';
import * as service from './auth.service.js';
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};
export async function login(req, res) {
  const result = await service.login(req.validated.body);
  res.cookie('portal_session', result.token, {
    ...cookieOptions,
    maxAge: env.JWT_TTL_SECONDS * 1000,
  });
  // Browser clients use HttpOnly cookies. Explicit bearer mode supports Postman and server clients.
  const { token, ...data } = result;
  respond(
    res,
    req.headers['x-auth-mode'] === 'bearer' ? { ...data, accessToken: token } : data,
    'Logged in successfully.',
  );
}
export async function logout(req, res) {
  await service.logout(req.auth);
  res.clearCookie('portal_session', cookieOptions);
  respond(res, null, 'Logged out successfully.');
}
export const me = (req, res) =>
  respond(res, { user: req.auth.user, expiresAt: req.auth.expiresAt });
