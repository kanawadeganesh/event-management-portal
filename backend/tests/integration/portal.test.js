import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { io as connectSocket } from 'socket.io-client';
import { db } from '../../src/config/database.config.js';
import * as eventRepository from '../../src/modules/event/event.repository.js';
import { createApp } from '../../src/app.js';
import { initializeSockets } from '../../src/sockets/socket.server.js';
import { storage } from '../../src/utils/file-storage.js';
import { processCleanup } from '../../src/modules/media/media.service.js';
const app = createApp(),
  server = createServer(app),
  io = initializeSockets(server);
const api = request(app);
let user, category, adminToken, userToken, otherToken, url;
const auth = (token) => ({ Authorization: `Bearer ${token}` });
async function login(username, password = 'User@123') {
  return api.post('/api/v1/auth/login').set('X-Auth-Mode', 'bearer').send({ username, password });
}
const token = (response) => response.body.data.accessToken;
const png = await fs.readFile(
  new URL('../../prisma/sample-media/banner-tech.png', import.meta.url),
);
async function eventData(overrides = {}) {
  return {
    title: 'Integration event',
    description: 'An event built by the integration suite.',
    categoryId: category.id,
    publishDate: '2020-01-15',
    publishTime: '10:00',
    timezone: 'Asia/Kolkata',
    ...overrides,
  };
}
async function createEvent(overrides = {}, files = 1, owner = userToken) {
  let req = api.post('/api/v1/events').set(auth(owner));
  for (const [k, v] of Object.entries(await eventData(overrides))) req = req.field(k, v);
  for (let i = 0; i < files; i++)
    req = req.attach('photos', png, { filename: `photo-${i}.png`, contentType: 'image/png' });
  return req;
}
beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL)
    throw new Error('Integration tests require TEST_DATABASE_URL.');
  await db.fileCleanup.deleteMany();
  await db.eventMedia.deleteMany();
  await db.event.deleteMany();
  await db.session.deleteMany();
  // Only fixtures owned by this isolated test database are removed.
  await db.$executeRaw`DELETE FROM "Category"`;
  await db.user.deleteMany();
  const hash = await bcrypt.hash('User@123', 10);
  [, user] = await Promise.all(
    [
      ['admin', 'ADMIN'],
      ['user', 'USER'],
      ['other', 'USER'],
    ].map(([username, role]) =>
      db.user.create({ data: { username, name: username, passwordHash: hash, role } }),
    ),
  );
  category = await db.category.create({ data: { name: 'Testing' } });
  adminToken = token(await login('admin'));
  userToken = token(await login('user'));
  otherToken = token(await login('other'));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
  io.close();
  await new Promise((resolve) => server.close(resolve));
  await db.$disconnect();
  await fs.rm(process.env.UPLOAD_DIR, { recursive: true, force: true });
});
describe('authentication and authorization', () => {
  it('logs in and returns only safe user data', async () => {
    const res = await api.get('/api/v1/auth/me').set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
  it('rejects invalid credentials generically', async () => {
    const wrong = await login('user', 'wrong'),
      missing = await login('missing', 'wrong');
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toBe(missing.body.message);
  });
  it('protects private and admin endpoints', async () => {
    expect((await api.get('/api/v1/events/my-events')).status).toBe(401);
    expect((await api.get('/api/v1/admin/events').set(auth(userToken))).status).toBe(403);
  });
  it('rejects untrusted browser writes', async () => {
    const res = await api
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ username: 'user', password: 'User@123' });
    expect(res.status).toBe(403);
  });
  it('sets HttpOnly cookies without exposing a browser token', async () => {
    const res = await api
      .post('/api/v1/auth/login')
      .send({ username: 'other', password: 'User@123' });
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(res.body.data.accessToken).toBeUndefined();
    otherToken = token(await login('other'));
  });
  it('replaces the previous session and notifies only its verified socket', async () => {
    const old = userToken;
    const socket = connectSocket(url, {
      auth: { token: old },
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    const revoked = new Promise((resolve) => socket.once('session:revoked', resolve));
    const fresh = await login('user');
    userToken = token(fresh);
    expect((await revoked).code).toBe('SESSION_REVOKED');
    socket.disconnect();
    expect((await api.get('/api/v1/auth/me').set(auth(old))).body.code).toBe('SESSION_REVOKED');
    expect((await api.post('/api/v1/auth/logout').set(auth(old))).status).toBe(401);
    expect((await api.get('/api/v1/auth/me').set(auth(userToken))).status).toBe(200);
    const reconnected = connectSocket(url, {
      auth: { token: old },
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    const rejection = await new Promise((resolve) => reconnected.once('connect_error', resolve));
    expect(rejection.data.code).toBe('SESSION_REVOKED');
    reconnected.disconnect();
  });
  it('serializes simultaneous logins with exactly one winner', async () => {
    const results = await Promise.all([login('user'), login('user'), login('user')]);
    const checks = await Promise.all(
      results.map((r) => api.get('/api/v1/auth/me').set(auth(token(r)))),
    );
    expect(checks.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
    userToken = token(results[checks.findIndex((r) => r.status === 200)]);
  });
  it('rejects an invalid socket session', async () => {
    const socket = connectSocket(url, {
      auth: { token: 'invalid' },
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    const error = await new Promise((resolve) => socket.once('connect_error', resolve));
    expect(error.data.code).toBe('SESSION_EXPIRED');
    socket.disconnect();
  });
});
it('rejects expired persisted sessions and permits a fresh login', async () => {
  await db.session.update({
    where: { userId: (await db.user.findUnique({ where: { username: 'other' } })).id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  const response = await api.get('/api/v1/auth/me').set(auth(otherToken));
  expect(response.status).toBe(401);
  expect(response.body.code).toBe('SESSION_EXPIRED');
  otherToken = token(await login('other'));
});
describe('categories', () => {
  it('creates deep nesting and returns a hierarchical tree', async () => {
    const child = await api
      .post('/api/v1/admin/categories')
      .set(auth(adminToken))
      .send({ name: 'Child', parentId: category.id });
    expect(child.status).toBe(201);
    const grandchild = await api
      .post('/api/v1/admin/categories')
      .set(auth(adminToken))
      .send({ name: 'Grandchild', parentId: child.body.data.id });
    expect(grandchild.status).toBe(201);
    const tree = await api.get('/api/v1/categories');
    expect(tree.body.data[0].children[0].children[0].name).toBe('Grandchild');
  });
  it('enforces root and sibling uniqueness including case', async () => {
    const results = await Promise.all(
      [' testing ', 'TESTING'].map((name) =>
        api.post('/api/v1/admin/categories').set(auth(adminToken)).send({ name }),
      ),
    );
    expect(results.map((r) => r.status)).toEqual([409, 409]);
    const res = await api
      .post('/api/v1/admin/categories')
      .set(auth(adminToken))
      .send({ name: 'Child', parentId: category.id });
    expect(res.status).toBe(409);
  });
  it('serializes duplicate root creation at the database boundary', async () => {
    const responses = await Promise.all(
      [1, 2].map(() =>
        api
          .post('/api/v1/admin/categories')
          .set(auth(adminToken))
          .send({ name: 'Concurrent root' }),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('prevents circular hierarchies even through direct database writes', async () => {
    const child = await db.category.findFirst({ where: { parentId: category.id } });
    const grandchild = await db.category.findFirst({ where: { parentId: child.id } });
    await expect(
      db.category.update({ where: { id: category.id }, data: { parentId: grandchild.id } }),
    ).rejects.toThrow();
    expect((await db.category.findUnique({ where: { id: category.id } })).parentId).toBeNull();
  });
  it('rejects missing parents and non-admin creation', async () => {
    expect(
      (
        await api
          .post('/api/v1/admin/categories')
          .set(auth(adminToken))
          .send({ name: 'Missing parent', parentId: '99999999-9999-4999-8999-999999999999' })
      ).status,
    ).toBe(404);
    expect(
      (await api.post('/api/v1/admin/categories').set(auth(userToken)).send({ name: 'Nope' }))
        .status,
    ).toBe(403);
  });
});
describe('event workflows and visibility', () => {
  let event;
  it('creates events with multiple content-verified photos', async () => {
    const res = await createEvent({}, 2);
    expect(res.status).toBe(201);
    event = res.body.data;
    expect(event.media).toHaveLength(2);
    expect(event.userId).toBe(user.id);
    expect(event.publishAt).toBe('2020-01-15T04:30:00.000Z');
  });
  it('rejects forged files without leaking written files', async () => {
    const before = await fs.readdir(process.env.UPLOAD_DIR);
    let req = api.post('/api/v1/events').set(auth(userToken));
    for (const [k, v] of Object.entries(await eventData())) req = req.field(k, v);
    const res = await req.attach('photos', Buffer.from('not an image'), {
      filename: 'fake.png',
      contentType: 'image/png',
    });
    expect(res.status).toBe(415);
    expect(await fs.readdir(process.env.UPLOAD_DIR)).toEqual(before);
  });
  it('accepts the advertised ten photos, including one of exactly 5 MiB', async () => {
    let req = api.post('/api/v1/events').set(auth(userToken));
    for (const [key, value] of Object.entries(await eventData({ title: 'Photo limits' })))
      req = req.field(key, value);
    const maxSize = 5 * 1024 * 1024;
    req = req.attach('photos', Buffer.concat([png], maxSize), 'full.png');
    for (let i = 1; i < 10; i++) req = req.attach('photos', png, 'sample.png');
    const res = await req;
    expect(res.status).toBe(201);
    expect(res.body.data.media).toHaveLength(10);
    expect(res.body.data.media.some((photo) => photo.fileSize === maxSize)).toBe(true);
  });
  it('reports malformed multipart requests as client errors', async () => {
    const res = await api
      .post('/api/v1/events')
      .set(auth(userToken))
      .set('Content-Type', 'multipart/form-data')
      .send('missing boundary');
    expect(res.status).toBe(400);
  });
  it('keeps public photos accessible after session replacement without granting private access', async () => {
    const stale = await login('other');
    const cookie = stale.headers['set-cookie'][0].split(';')[0];
    otherToken = token(await login('other'));
    const me = await api.get('/api/v1/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(401);
    expect(me.body.message).toMatch(/another browser/i);
    expect((await api.get(event.media[0].url).set('Cookie', cookie)).status).toBe(200);
    expect((await api.get(event.media[0].url).set(auth(token(stale)))).status).toBe(401);
    const hidden = await createEvent({ publishDate: '2099-10-01' }, 1, otherToken);
    expect((await api.get(hidden.body.data.media[0].url).set('Cookie', cookie)).status).toBe(404);
    expect(
      (await api.get('/api/v1/events/' + hidden.body.data.id).set('Cookie', cookie)).status,
    ).toBe(404);
  });
  it('includes organizer and file metadata in filtered admin results without exposing storage paths', async () => {
    const res = await api
      .get('/api/v1/admin/events')
      .set(auth(adminToken))
      .query({ status: 'published', search: 'Integration event', timezone: 'America/New_York' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    const [row] = res.body.data;
    expect(row.user).toEqual({
      id: user.id,
      name: user.name,
      username: user.username,
      role: 'USER',
    });
    expect(row.media).toHaveLength(2);
    expect(row.media[0]).toMatchObject({ mimeType: 'image/png', fileSize: png.length });
    expect(row.media[0]).not.toHaveProperty('filePath');
    expect(row.localPublishAt).toBe('2020-01-14T23:30:00.000-05:00');
  });
  it('rejects oversized files and excess photos', async () => {
    let req = api.post('/api/v1/events').set(auth(userToken));
    for (const [k, v] of Object.entries(await eventData())) req = req.field(k, v);
    expect(
      (await req.attach('photos', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'large.png' }))
        .status,
    ).toBe(413);
    expect((await createEvent({}, 11)).status).toBe(422);
  });
  it('rejects invalid categories, timezones and DST input', async () => {
    expect((await createEvent({ categoryId: '99999999-9999-4999-8999-999999999999' })).status).toBe(
      404,
    );
    expect((await createEvent({ timezone: 'Fake/Zone' })).status).toBe(422);
    expect(
      (
        await createEvent({
          publishDate: '2027-11-07',
          publishTime: '01:30',
          timezone: 'America/New_York',
        })
      ).status,
    ).toBe(422);
  });
  it('hides future event detail and media except for owner/admin', async () => {
    const res = await createEvent({ title: 'Future private event', publishDate: '2099-01-01' });
    const future = res.body.data;
    expect((await api.get(`/api/v1/events/${future.id}`)).status).toBe(404);
    expect((await api.get(future.media[0].url)).status).toBe(404);
    expect((await api.get(`/api/v1/events/${future.id}`).set(auth(otherToken))).status).toBe(404);
    expect((await api.get(future.media[0].url).set(auth(userToken))).status).toBe(200);
    expect((await api.get(`/api/v1/admin/events/${future.id}`).set(auth(adminToken))).status).toBe(
      200,
    );
    const list = await api.get('/api/v1/events');
    expect(list.body.data.some((e) => e.id === future.id)).toBe(false);
  });
  it('makes a scheduled event visible at the exact current time', async () => {
    const publishAt = new Date('2030-01-01T00:00:00.000Z');
    const fixture = await db.event.create({
      data: {
        title: 'Boundary event',
        description: 'A controlled clock publishing test.',
        categoryId: category.id,
        userId: user.id,
        publishAt,
        timezone: 'UTC',
      },
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(publishAt - 1));
      expect((await api.get(`/api/v1/events/${fixture.id}`)).status).toBe(404);
      vi.setSystemTime(publishAt);
      expect((await api.get(`/api/v1/events/${fixture.id}`)).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });
  it('supports pagination, title search, category filter and status', async () => {
    const res = await api.get('/api/v1/events').query({
      limit: 1,
      search: 'Integration',
      categoryId: category.id,
      timezone: 'America/New_York',
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].localPublishAt).toContain('-05:00');
    expect(res.body.pagination.total).toBeGreaterThan(0);
    expect((await api.get('/api/v1/events?limit=101')).status).toBe(422);
    const waiting = await api.get('/api/v1/admin/events?status=waiting').set(auth(adminToken));
    expect(waiting.body.data.every((e) => e.status === 'WAITING')).toBe(true);
  });
  it('treats wildcard characters as literal title text', async () => {
    const res = await createEvent({ title: '100%_complete' }, 0);
    const list = await api.get('/api/v1/events').query({ search: '%_' });
    expect(list.body.data.map((row) => row.id)).toEqual([res.body.data.id]);
  });
  it('rejects blank titles, short descriptions, impossible dates and invalid hours', async () => {
    for (const fields of [
      { title: '   ' },
      { description: 'short' },
      { publishDate: '2027-02-29' },
      { publishTime: '24:00' },
    ])
      expect((await createEvent(fields, 0)).status).toBe(422);
  });
  it('enforces ownership and soft-delete visibility', async () => {
    expect((await api.delete(`/api/v1/events/${event.id}`).set(auth(otherToken))).status).toBe(403);
    expect((await api.delete(`/api/v1/events/${event.id}`).set(auth(userToken))).status).toBe(200);
    expect((await api.get(`/api/v1/events/${event.id}`)).status).toBe(404);
    expect((await api.get(event.media[0].url)).status).toBe(404);
    expect((await api.get(event.media[0].url).set(auth(adminToken))).status).toBe(200);
  });
  it('restores soft-deleted events and requires soft deletion before permanent deletion', async () => {
    const restored = await api
      .patch(`/api/v1/admin/events/${event.id}/restore`)
      .set(auth(adminToken));
    expect(restored.body.data.status).toBe('PUBLISHED');
    expect(
      (await api.delete(`/api/v1/admin/events/${event.id}/permanent`).set(auth(adminToken))).status,
    ).toBe(409);
    expect(
      (await api.delete(`/api/v1/admin/events/${event.id}/permanent`).set(auth(userToken))).status,
    ).toBe(403);
  });
  it('permanently deletes records and retries failed filesystem cleanup', async () => {
    const names = await db.eventMedia.findMany({
      where: { eventId: event.id },
      select: { fileName: true },
    });
    await api.delete(`/api/v1/admin/events/${event.id}`).set(auth(adminToken));
    const spy = vi.spyOn(storage, 'remove').mockRejectedValue(new Error('disk unavailable'));
    try {
      expect(
        (await api.delete(`/api/v1/admin/events/${event.id}/permanent`).set(auth(adminToken)))
          .status,
      ).toBe(200);
      expect(await db.event.findUnique({ where: { id: event.id } })).toBeNull();
      expect(await db.eventMedia.count({ where: { eventId: event.id } })).toBe(0);
      expect(await db.fileCleanup.count()).toBe(2);
    } finally {
      spy.mockRestore();
    }
    await processCleanup();
    expect(await db.fileCleanup.count()).toBe(0);
    for (const m of names) await expect(fs.stat(storage.resolve(m.fileName))).rejects.toThrow();
  });
  it('compensates saved files when event persistence fails', async () => {
    const before = await fs.readdir(process.env.UPLOAD_DIR);
    const spy = vi
      .spyOn(eventRepository, 'createEvent')
      .mockRejectedValueOnce(new Error('transaction unavailable'));
    try {
      expect((await createEvent()).status).toBe(500);
    } finally {
      spy.mockRestore();
    }
    expect(await fs.readdir(process.env.UPLOAD_DIR)).toEqual(before);
  });
  it('returns dashboard counts and database health', async () => {
    const stats = await api.get('/api/v1/admin/dashboard/stats').set(auth(adminToken));
    expect(stats.status).toBe(200);
    expect(stats.body.data.total).toBe(
      stats.body.data.published + stats.body.data.waiting + stats.body.data.deleted,
    );
    expect((await api.get('/api/v1/health')).status).toBe(200);
  });
});
it('rate limits repeated login attempts', async () => {
  let res;
  for (let i = 0; i < 35; i++) res = await login('missing', 'wrong');
  expect(res.status).toBe(429);
  expect(res.body.code).toBe('RATE_LIMITED');
});
