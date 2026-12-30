import { z } from 'zod';
export const categorySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    parentId: z.string().uuid().nullable().default(null),
  })
  .strict();
export const categoryIdSchema = z.object({ categoryId: z.string().uuid() });
