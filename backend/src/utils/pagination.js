import { z } from 'zod';
import { validTimezone } from './timezone.js';
export const timezoneSchema = z.string().max(100).refine(validTimezone, 'Invalid IANA timezone.');
export const listSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(200).optional(),
    categoryId: z.string().uuid().optional(),
    sort: z.enum(['asc', 'desc']).default('desc'),
    timezone: timezoneSchema.default('UTC'),
  })
  .strict();
export const pagination = (q, total) => ({
  page: q.page,
  limit: q.limit,
  total,
  totalPages: Math.ceil(total / q.limit),
});
