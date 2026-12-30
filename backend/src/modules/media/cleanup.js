import { processCleanup } from './media.service.js';
import { db } from '../../config/database.config.js';
try {
  await processCleanup();
} finally {
  await db.$disconnect();
}
