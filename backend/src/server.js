import { createServer } from 'node:http';
import { createApp } from './app.js';
import { db } from './config/database.config.js';
import { env } from './config/env.config.js';
import { logger } from './config/logger.config.js';
import { initializeSockets } from './sockets/socket.server.js';
import { processCleanup } from './modules/media/media.service.js';
const server = createServer(createApp());
const io = initializeSockets(server);
try {
  await db.$connect();
  await processCleanup();
  server.listen(env.PORT, '0.0.0.0', () => logger.info('API started', { port: env.PORT }));
} catch (error) {
  logger.error('Database startup failure', { errorName: error.name });
  await db.$disconnect();
  process.exitCode = 1;
  io.close();
}
// This timer only drains filesystem cleanup jobs; publishing is always a database-time predicate.
const cleanupTimer = setInterval(
  () => processCleanup().catch(() => logger.error('Cleanup worker failed')),
  60000,
);
cleanupTimer.unref();
let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  logger.info('Graceful shutdown', { signal });
  clearInterval(cleanupTimer);
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  io.close();
  await new Promise((resolve) => server.close(resolve));
  await db.$disconnect();
  clearTimeout(timeout);
}
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => shutdown(signal));
