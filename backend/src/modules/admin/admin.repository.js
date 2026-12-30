import { db } from '../../config/database.config.js';
import { eventSelect } from '../event/event.repository.js';
export const dashboard = (now) =>
  db.$transaction(
    [
      db.event.count(),
      db.event.count({ where: { deletedAt: null, publishAt: { lte: now } } }),
      db.event.count({ where: { deletedAt: null, publishAt: { gt: now } } }),
      db.event.count({ where: { deletedAt: { not: null } } }),
      db.category.count(),
      db.event.findMany({
        take: 5,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: eventSelect,
      }),
    ],
    { isolationLevel: 'RepeatableRead' },
  );
