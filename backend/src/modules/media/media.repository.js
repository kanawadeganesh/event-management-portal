import { db } from '../../config/database.config.js';
export const getMedia = (id) =>
  db.eventMedia.findUnique({
    where: { id },
    include: { event: { select: { userId: true, publishAt: true, deletedAt: true } } },
  });
export const queueCleanup = (names) =>
  names.length
    ? db.fileCleanup.createMany({
        data: names.map((fileName) => ({ fileName })),
        skipDuplicates: true,
      })
    : Promise.resolve();
export const pendingCleanup = () =>
  db.fileCleanup.findMany({ take: 100, orderBy: { createdAt: 'asc' } });
export const completeCleanup = (id) => db.fileCleanup.deleteMany({ where: { id } });
export const failedCleanup = (id) =>
  db.fileCleanup.updateMany({ where: { id }, data: { attempts: { increment: 1 } } });
