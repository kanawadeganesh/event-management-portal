import { z } from 'zod';
import { listSchema, timezoneSchema } from '../../utils/pagination.js';
export const createEventSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(10000),
    categoryId: z.string().uuid(),
    publishDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    publishTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    timezone: timezoneSchema,
  })
  .strict();
export const eventIdSchema = z.object({ eventId: z.string().uuid() });
export const publicListSchema = listSchema;
export const adminListSchema = listSchema.extend({
  status: z.enum(['all', 'published', 'waiting', 'deleted']).default('all'),
});
export const detailSchema = z.object({ timezone: timezoneSchema.default('UTC') }).strict();
