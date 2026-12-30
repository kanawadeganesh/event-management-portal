export const CODES = Object.freeze(
  Object.fromEntries(
    [
      'VALIDATION_ERROR',
      'UNAUTHORIZED',
      'SESSION_REVOKED',
      'SESSION_EXPIRED',
      'FORBIDDEN',
      'NOT_FOUND',
      'CONFLICT',
      'INTERNAL_ERROR',
      'RATE_LIMITED',
      'INVALID_TIMEZONE',
      'INVALID_LOCAL_TIME',
      'INVALID_FILE',
    ].map((key) => [key, key]),
  ),
);
