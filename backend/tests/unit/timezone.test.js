import { describe, it, expect } from 'vitest';
import { toPublishInstant, localTime } from '../../src/utils/timezone.js';
import { statusOf } from '../../src/modules/event/event.service.js';
import { buildTree } from '../../src/modules/category/category.service.js';
describe('Timezone normalization', () => {
  it('converts Kolkata to UTC and New York consistently', () => {
    const instant = toPublishInstant('2027-01-15', '10:00', 'Asia/Kolkata');
    expect(instant.toISOString()).toBe('2027-01-15T04:30:00.000Z');
    expect(localTime(instant, 'America/New_York')).toContain('2027-01-14T23:30:00');
  });
  it.each([
    ['2027-03-14', '02:30'],
    ['2027-11-07', '01:30'],
  ])('rejects DST gap and overlap: %s %s', (date, time) =>
    expect(() => toPublishInstant(date, time, 'America/New_York')).toThrow(),
  );
  it('rejects invalid calendar dates', () =>
    expect(() => toPublishInstant('2027-02-30', '12:00', 'UTC')).toThrow());
  it('rejects invalid zones', () =>
    expect(() => toPublishInstant('2027-01-01', '12:00', 'Fake/Zone')).toThrow());
  it('publishes at the exact boundary', () => {
    const publishAt = new Date('2027-01-01T00:00:00Z');
    expect(statusOf({ publishAt }, new Date(publishAt - 1))).toBe('WAITING');
    expect(statusOf({ publishAt }, publishAt)).toBe('PUBLISHED');
    expect(statusOf({ publishAt, deletedAt: publishAt }, publishAt)).toBe('DELETED');
  });
});
it('constructs an unordered multi-level category tree in one pass', () => {
  const result = buildTree([
    { id: 'c', parentId: 'b' },
    { id: 'a', parentId: null },
    { id: 'b', parentId: 'a' },
  ]);
  expect(result[0].children[0].children[0].id).toBe('c');
});
