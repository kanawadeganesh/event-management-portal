import winston from 'winston';
import { env } from './env.config.js';
// Log metadata is allowlisted at call sites; bodies, headers and credentials are never logged.
export const logger = winston.createLogger({
  level: env.NODE_ENV === 'test' ? 'error' : 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});
