import { db } from '../../config/database.config.js';
export const findByUsername = (username) => db.user.findUnique({ where: { username } });
