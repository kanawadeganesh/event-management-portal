import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { randomUUID } from 'node:crypto';
import { env } from './config/env.config.js';
import { logger } from './config/logger.config.js';
import { openapi } from './config/swagger.config.js';
import { routes } from './routes/index.js';
import { csrfProtection } from './middlewares/auth.middleware.js';
import { apiLimiter } from './middlewares/rate-limit.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { notFound } from './middlewares/not-found.middleware.js';
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.set('X-Request-ID', req.id);
    const started = Date.now();
    res.on('finish', () =>
      logger.info('HTTP request', {
        requestId: req.id,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - started,
      }),
    );
    next();
  });
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(cors({ origin: env.origins, credentials: true, exposedHeaders: ['X-Request-ID'] }));
  app.use(express.json({ limit: '64kb' }), cookieParser(), csrfProtection(env.origins));
  app.get('/api-docs/openapi.json', (req, res) => res.json(openapi));
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(openapi, {
      swaggerOptions: {
        persistAuthorization: false,
        requestInterceptor: (request) => {
          if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method))
            request.headers['X-CSRF-Protection'] = '1';
          return request;
        },
      },
    }),
  );
  app.use(
    '/api/v1',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    },
    apiLimiter,
    routes,
  );
  app.use(notFound, errorHandler);
  return app;
}
