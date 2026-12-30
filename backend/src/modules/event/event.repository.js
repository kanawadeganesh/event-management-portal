import { db } from '../../config/database.config.js';
import { publicUser } from '../user/user.repository.js';
export const eventSelect = {
  id: true,
  title: true,
  description: true,
  userId: true,
  categoryId: true,
  publishAt: true,
  timezone: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  user: { select: publicUser },
  category: { select: { id: true, name: true, parentId: true } },
  media: {
    select: { id: true, originalName: true, mimeType: true, fileSize: true },
    orderBy: { createdAt: 'asc' },
  },
};
export const findEvent = (id) => db.event.findUnique({ where: { id }, select: eventSelect });
export const createEvent = (data, media) =>
  db.$transaction((tx) =>
    tx.event.create({ data: { ...data, media: { create: media } }, select: eventSelect }),
  );
export const listEvents = (where, q) =>
  db.$transaction(
    [
      db.event.findMany({
        where,
        select: eventSelect,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        orderBy: [{ publishAt: q.sort }, { id: q.sort }],
      }),
      db.event.count({ where }),
    ],
    { isolationLevel: 'RepeatableRead' },
  );
export const updateDeleted = (id, userId, deletedAt) =>
  db.event.updateMany({ where: { id, ...(userId ? { userId } : {}) }, data: { deletedAt } });
/** Lock the event while checking deletion state and creating a durable file-deletion outbox. */
export const destroyEvent = (id) =>
  db.$transaction(async (tx) => {
    const rows =
      await tx.$queryRaw`SELECT id, "deletedAt" FROM "Event" WHERE id = ${id}::uuid FOR UPDATE`;
    if (!rows.length) return 'missing';
    if (!rows[0].deletedAt) return 'active';
    const media = await tx.eventMedia.findMany({
      where: { eventId: id },
      select: { fileName: true },
    });
    if (media.length)
      await tx.fileCleanup.createMany({
        data: media.map((m) => ({ fileName: m.fileName })),
        skipDuplicates: true,
      });
    await tx.event.delete({ where: { id } });
    return 'deleted';
  });
