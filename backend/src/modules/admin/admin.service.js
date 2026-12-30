import { dashboard } from './admin.repository.js';
import { serializeEvent } from '../event/event.service.js';
export async function stats(timezone) {
  const now = new Date();
  const [total, published, waiting, deleted, categories, recent] = await dashboard(now);
  return {
    total,
    published,
    waiting,
    deleted,
    categories,
    recent: recent.map((event) => serializeEvent(event, timezone, now)),
  };
}
