import { db } from '../../config/database.config.js';
import { publicUser } from '../user/user.repository.js';
export const findSession = (id) =>
  db.session.findUnique({ where: { id }, include: { user: { select: publicUser } } });
/** Lock the user row so simultaneous logins replace sessions in commit order. */
export const replaceSession = (userId, id, expiresAt) =>
  db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
    const previous = await tx.session.findUnique({ where: { userId }, select: { id: true } });
    await tx.session.upsert({
      where: { userId },
      create: { id, userId, expiresAt },
      update: { id, expiresAt, createdAt: new Date() },
    });
    return previous?.id;
  });
// Matching both keys prevents a stale browser from deleting a replacement session.
export const deleteSession = (id, userId) => db.session.deleteMany({ where: { id, userId } });
