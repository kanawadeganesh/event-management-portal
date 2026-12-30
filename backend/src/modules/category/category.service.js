import { CODES } from '../../constants/error-codes.js';
import * as repository from './category.repository.js';
import { ApiError } from '../../utils/api-error.js';
/** Build arbitrary-depth trees in O(n) without recursive database round trips. */
export function buildTree(rows) {
  const map = new Map(rows.map((row) => [row.id, { ...row, children: [] }])),
    roots = [];
  for (const row of rows) {
    const item = map.get(row.id);
    if (row.parentId) map.get(row.parentId)?.children.push(item);
    else roots.push(item);
  }
  return roots;
}
export async function list() {
  return buildTree(await repository.listCategories());
}
export async function get(id) {
  const item = await repository.findCategory(id);
  if (!item) throw new ApiError(404, 'Category not found.', CODES.NOT_FOUND);
  return item;
}
export async function create(data) {
  if (data.parentId) await get(data.parentId);
  return repository.insertCategory(data);
}
