import { db } from '../../config/database.config.js';
export const listCategories = () =>
  db.category.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }] });
export const findCategory = (id) => db.category.findUnique({ where: { id } });
export const insertCategory = (data) => db.category.create({ data });
