# Gather · Event Management Portal

A Node.js and PostgreSQL API with a React workspace for scheduling, discovering and moderating events. The project includes the complete source, a PostgreSQL dump, matching sample media, migrations, a seed script, a Postman collection and executable tests.

## Quick start for reviewers

The repository includes public demo environment files for Docker, the API, the frontend and tests. All demo values are ready to use locally. No private key, external service account or extra configuration file is required.

With Docker Engine and Compose v2 installed and ports 4000 and 5173 free, run these commands.

```sh
git clone https://github.com/kanawadeganesh/event-management-portal.git
cd event-management-portal
docker compose up --build -d
docker compose ps
```

Open [Gather](http://localhost:5173) and sign in with `admin` / `Admin@123` or `user` / `User@123`. The [Swagger UI](http://localhost:4000/api-docs/) and [Postman collection](postman/EventPortal.postman_collection.json) cover the API. The [database snapshot](database/database.sql) is optional for Compose because the seed runs automatically.

Compose starts PostgreSQL on its internal network, deploys migrations, seeds demo data and runs the API and nginx frontend. Use `docker compose logs backend migrate seed` to inspect startup and `docker compose down` to stop. The database and uploads use persistent volumes. The manual installation below was tested locally. Docker was unavailable on the verification host.

**Local demo only.** The credentials and JWT signing value are public. Keep this demo on localhost. Use separate credentials and a new random signing key before any deployment.

## Run locally without Docker

Use **Node.js 20.19+ or 22.12+ on a supported even-numbered release**, npm and **PostgreSQL 16**. Node.js 20.20.2 was used for verification. The commands below use a POSIX shell. Start PostgreSQL and make sure ports 4000 and 5173 are free.

From the project root, create a local role and database. Replace `postgres` with your database administrator if needed. Skip role creation if you already have a role and update the connection string in `backend/.env.local` accordingly.

```sh
psql -U postgres -c "CREATE ROLE portal LOGIN PASSWORD 'portal';"
createdb -U postgres -O portal event_portal
```

Run the API in terminal 1.

```sh
cd backend
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm start
```

Run the frontend in terminal 2 from the project root.

```sh
cd frontend
npm ci
npm run dev
```

Open [Gather](http://localhost:5173), [API health](http://localhost:4000/api/v1/health) or [Swagger UI](http://localhost:4000/api-docs/). Vite proxies API and Socket.IO traffic to port 4000. For API development with automatic restarts, use `npm run dev` in `backend`.

### Demo sign-in

| Username | Password | Role |
|---|---|---|
| admin | Admin@123 | Administrator |
| user | User@123 | Organizer |
| user2 | User@123 | Organizer |

The seed creates 13 categories and six events with photos. Three are already published, two are scheduled and one is deleted. Running the seed again resets demo passwords and schedules. Use these accounts and example secrets only in local development.

### Restore the supplied database

For the exact snapshot, use a fresh, empty database. Run the following from the project root after creating the role. This replaces the migration and seed steps above.

```sh
createdb -U postgres -O portal event_portal_restored
psql -h localhost -U portal -d event_portal_restored -v ON_ERROR_STOP=1 -f database/database.sql
```

Set `DATABASE_URL=postgresql://portal:portal@localhost:5432/event_portal_restored?schema=public` in `backend/.env.local`, keep `UPLOAD_DIR=uploads`, generate the Prisma client and start the API. The six PNGs in `backend/uploads` match the media rows in the dump. The snapshot contains demo password hashes and no active sessions. Its fixed dates may have passed by the time you restore it. Use `npm run db:seed` to refresh the demo schedules relative to today.

## Try the assignment scenarios

1. **Schedule an event.** Sign in as `user`, choose Create event, add a title, description, category and several photos, then set a publish time a few minutes ahead. The event appears in My events as Waiting. Discover events excludes it until publication. A past date publishes immediately.
2. **Compare timezones.** Change the display timezone in the header. The list and details show the same instant in the selected zone. Details also show the original schedule and UTC. For example, 10:00 on 15 January 2027 in Asia/Kolkata is 04:30 UTC and 23:30 on 14 January in America/New_York. The display zone initially follows the browser. Changing it does not reschedule an event.
3. **Check a second login.** Sign in as `user` in Safari, then as `user` in Chrome. The first browser shows a session-ended dialog explaining the other login. Continue to sign in there and repeat in reverse. The latest browser retains access to My events. Use separate browsers or isolated profiles because normal tabs share cookies.
4. **Moderate events.** Sign in as `admin`. In Manage events, filter by Published, Waiting or Deleted. Open a card to inspect organizer details, images, original filenames, file types and sizes. Confirm a temporary deletion to hide the event. From Deleted, restore it or confirm permanent deletion. Permanent deletion also queues removal of the associated files.
5. **Create nested categories.** In Categories, use Add category for a root or the plus beside any existing category for a child. Try Technology → Web Development → React.js. Duplicate sibling names are rejected without regard to case.

## API access

The [endpoint reference](docs/api-documentation.md) covers methods, payloads, permissions and validation. The API base is `http://localhost:4000/api/v1`. Download the [OpenAPI document](http://localhost:4000/api-docs/openapi.json) or use Swagger UI. Expand `POST /auth/login`, select **Try it out**, enter demo credentials and execute. In development the browser receives an HttpOnly cookie and Swagger adds the CSRF header to writes.

```sh
curl 'http://localhost:4000/api/v1/health'
curl 'http://localhost:4000/api/v1/events?timezone=Asia%2FKolkata&page=1&limit=10'
curl -X POST 'http://localhost:4000/api/v1/auth/login' \
  -H 'Content-Type: application/json' -H 'X-Auth-Mode: bearer' \
  -d '{"username":"user","password":"User@123"}'
```

### Postman

Import the two JSON files in `postman/` and select **Gather Local**. Run the collection in order against a seeded development database. Login requests a bearer token and saves it to the environment. Later requests use the token and IDs from previous responses. The run creates a category and a temporary event, then removes that event. It ends any previous session for the demo admin. The new category remains available for inspection.

Set the Postman working directory to the extracted project root. If prompted, select `backend/prisma/sample-media/banner-tech.png` for the `photos` attachment. With the optional Postman CLI installed, run the following from that root.

```sh
postman collection run postman/EventPortal.postman_collection.json \
  -e postman/Local.postman_environment.json --working-dir "$PWD" \
  --no-insecure-file-read --no-report-events
```

## Tests and build

**Integration tests clear all records in their configured test database.** Create a disposable database ending in `_test`. The included `backend/.env.test` points to `event_portal_test`. Use `backend/.env.test.local` to override it. An exported variable takes precedence over both files.

```sh
createdb -U postgres -O portal event_portal_test
cd backend
DATABASE_URL=postgresql://portal:portal@localhost:5432/event_portal_test npm run db:migrate
npm test
npm run test:integration
npm run lint
npx prettier --check src tests prisma/seed.js
cd ../frontend
npm run lint
npm run build
```

See [verification results](docs/verification.md) for the checks performed and their limitations.

## Configuration

| File | Settings |
|---|---|
| backend/.env | DATABASE_URL, JWT_SECRET (at least 32 characters), NODE_ENV, PORT (4000), JWT_TTL_SECONDS (28800) |
| backend/.env | FRONTEND_ORIGINS (comma-separated exact origins), UPLOAD_DIR (uploads), LOGIN_RATE_LIMIT (10 failed attempts per IP per 15 minutes), TRUST_PROXY (0) |
| backend/.env.test | TEST_DATABASE_URL for destructive integration fixtures only |
| frontend/.env | Optional VITE_API_URL (defaults to /api/v1) and VITE_SOCKET_URL (defaults to same origin) |
| Shell | API_PROXY_TARGET overrides Vite's development proxy destination, normally http://127.0.0.1:4000 |
| Root .env | Compose only, with POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB and JWT_SECRET |

For manual setup, the default database login is `portal` / `portal` at `localhost:5432`. Use `backend/.env.local` for local overrides or export environment variables in your shell. Keep private values out of tracked files. Percent-encode credentials in database URLs. If the frontend port changes, add that exact origin to FRONTEND_ORIGINS and restart the API. Development also allows Swagger on the local API port. Production cookies require HTTPS.

## Design

The backend uses Express 5, Prisma 6, PostgreSQL, Luxon, bcrypt, JWT, Socket.IO, Multer and Zod. The frontend uses React 19, Vite, React Router, TanStack Query, React Hook Form and Tailwind CSS. Both packages include npm lock files and ESLint configurations.

- PostgreSQL stores one active session per user. A row lock serializes simultaneous logins. HTTP and Socket.IO both check the persisted session. A signed-out session cannot delete a newer one. The UI rechecks the session every minute if realtime delivery is interrupted.
- Publication uses a UTC timestamp and the original IANA zone. Invalid dates, skipped times and repeated DST times return 422. Every public list query checks publication and deletion. An open list refreshes every 30 seconds. Owners and admins can inspect hidden events and photos.
- An event accepts up to ten JPEG, PNG or WebP images of up to 5 MiB each. The API checks binary signatures. It does not perform full image decoding or malware scanning. Files are served through visibility-checked routes.
- Temporary deletion retains media. Permanent deletion removes database rows and enqueues cleanup in one transaction. Failed file removals retry at startup and every minute. Run `npm run media:cleanup` in the backend to process a batch manually.

[Architecture and trade-offs](docs/architecture.md) describes data access, category constraints and the single-instance deployment model. The schema is in `backend/prisma/schema.prisma`. Use the included migrations to preserve the custom PostgreSQL constraints.
