import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
// No fallback to a developer's DATABASE_URL: integration runs require an explicitly named test DB.
dotenv.config({ path: ['.env.test.local', '.env.test'] });
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-at-least-thirty-two-characters';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://localhost:1/unit_test';
process.env.UPLOAD_DIR = fileURLToPath(new URL('../uploads-test/', import.meta.url));
process.env.LOGIN_RATE_LIMIT = '30';
const databaseName = new URL(process.env.DATABASE_URL).pathname;
if (!databaseName.endsWith('_test'))
  throw new Error('Refusing tests unless database name ends in _test.');
