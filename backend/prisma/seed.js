import '../src/config/load-env.js';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
const db = new PrismaClient();
const uploadRoot = path.resolve(process.env.UPLOAD_DIR || 'uploads');
async function category(name, parentId = null) {
  const existing = await db.category.findFirst({ where: { name, parentId } });
  return existing || db.category.create({ data: { name, parentId } });
}
try {
  if (process.env.NODE_ENV === 'production')
    throw new Error('Development seed is disabled in production.');
  const users = [];
  for (const [username, name, role, password] of [
    ['admin', 'Alex Morgan', 'ADMIN', 'Admin@123'],
    ['user', 'Jordan Lee', 'USER', 'User@123'],
    ['user2', 'Sam Rivera', 'USER', 'User@123'],
  ]) {
    const passwordHash = await bcrypt.hash(password, 12);
    users.push(
      await db.user.upsert({
        where: { username },
        create: { username, name, role, passwordHash },
        update: { name, role, passwordHash },
      }),
    );
  }
  const tech = await category('Technology'),
    web = await category('Web Development', tech.id);
  await category('Node.js', web.id);
  await category('React.js', web.id);
  await category('Artificial Intelligence', tech.id);
  const sports = await category('Sports'),
    cricket = await category('Cricket', sports.id);
  await category('T20', cricket.id);
  await category('ODI', cricket.id);
  await category('Football', sports.id);
  const community = await category('Community'),
    design = await category('Design'),
    music = await category('Music');
  const now = Date.now(),
    day = 86400000;
  const samples = [
    [
      'seed-community',
      'Community makers meetup',
      'Connect with local creators, share ideas, and build something meaningful together.',
      community,
      users[1],
      -day,
      null,
      'banner-community.png',
    ],
    [
      'seed-design',
      'Designing for everyone',
      'An open conversation about accessible products and thoughtful design.',
      design,
      users[0],
      -2 * day,
      null,
      'banner-design.png',
    ],
    [
      'seed-node',
      'Node.js engineering forum',
      'Practical talks on resilient APIs, testing, and modern backend engineering.',
      web,
      users[2],
      -3 * day,
      null,
      'banner-tech.png',
    ],
    [
      'seed-music',
      'An evening of live music',
      'A community showcase of local musicians, good company, and new connections.',
      music,
      users[1],
      3 * day,
      null,
      'banner-music.png',
    ],
    [
      'seed-workshop',
      'Future of the web workshop',
      'A hands-on session exploring the next wave of web development.',
      tech,
      users[0],
      7 * day,
      null,
      'banner-tech.png',
    ],
    [
      'seed-deleted',
      'Winter cricket gathering',
      'A friendly cricket meetup for players of all skill levels.',
      cricket,
      users[2],
      -day,
      new Date(now),
      'banner-community.png',
    ],
  ];
  await fs.mkdir(uploadRoot, { recursive: true });
  for (const [key, title, description, cat, user, offset, deletedAt, source] of samples) {
    // Stable IDs make rerunning the development seed update rather than duplicate events.
    const id = `00000000-0000-4000-8000-${String(samples.findIndex((s) => s[0] === key) + 1).padStart(12, '0')}`;
    const event = await db.event.upsert({
      where: { id },
      create: {
        id,
        title,
        description,
        categoryId: cat.id,
        userId: user.id,
        publishAt: new Date(now + offset),
        timezone: 'Asia/Kolkata',
        deletedAt,
      },
      update: { title, description, publishAt: new Date(now + offset), deletedAt },
    });
    if (!(await db.eventMedia.count({ where: { eventId: event.id } }))) {
      const fileName = `${randomUUID()}.png`;
      await fs.copyFile(
        new URL(`./sample-media/${source}`, import.meta.url),
        path.join(uploadRoot, fileName),
      );
      const stat = await fs.stat(path.join(uploadRoot, fileName));
      await db.eventMedia.create({
        data: {
          eventId: event.id,
          fileName,
          filePath: fileName,
          originalName: source,
          mimeType: 'image/png',
          fileSize: stat.size,
        },
      });
    }
  }
  process.stdout.write(
    'Development seed complete: admin / user / user2. See README for development-only passwords.\n',
  );
} finally {
  await db.$disconnect();
}
