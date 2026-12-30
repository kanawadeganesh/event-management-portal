# Architecture and decisions

```mermaid
flowchart LR
  React[React / TanStack Query] -->|HTTP + cookie + CSRF header| Routes[Express routes and middleware]
  React <-->|Authenticated Socket.IO| Socket[Session rooms]
  Routes --> Controllers
  Controllers --> Services
  Services --> Repositories
  Repositories --> Prisma
  Prisma --> PostgreSQL
  Services --> Storage[Local file storage]
  PostgreSQL --> Outbox[FileCleanup outbox]
  Outbox --> Storage
```

Each feature owns its routes, validation, controller, service and repository where needed. Controllers map HTTP input/output; repositories own database queries. The user module supplies the safe user projection, and sessions supply shared authentication. Shared modules do not create redundant CRUD endpoints.

## Session consistency

The database enforces `Session.userId UNIQUE`. After a bcrypt comparison, login locks the User row with `SELECT ... FOR UPDATE`. Under that lock it reads the previous session and upserts a fresh UUID and expiry. This serializes competing logins without transaction retry loops: exactly one persisted session remains. After commit it emits revocation only to the replaced session room and disconnects those sockets. The JWT includes subject and session UUID, issuer, audience and expiry. Every protected request verifies its signature and persisted session. Logout deletes by both session ID and user ID, so a request authenticated just before replacement cannot delete its successor.

Sockets authenticate the same cookie or explicit bearer token. The server chooses room names; clients cannot join rooms. Joining before a second persisted-session check closes the connection-handshake/revocation race. Expiry disconnects established sockets and reconnection authenticates afresh. If real-time delivery is unavailable, HTTP 401 remains authoritative; the frontend checks periodically and on subsequent API actions. Revocation delivery is best effort during a network outage.

## Time and visibility

Luxon parses the supplied wall time with its IANA timezone. A round-trip to the original wall time rejects spring-forward normalization and invalid calendar dates. `getPossibleOffsets()` rejects fall-back ambiguity. PostgreSQL stores `Timestamptz(3)` values. List filters and response statuses share the same instant for a request. Tests use a controlled Date around the publishing boundary. The UI uses Intl with the selected timezone, initially the browser's zone. Responses retain UTC, the original zone and the requested local representation. Host and DB clocks should use NTP.

## Data access

Event lists use database offset pagination with an explicit page-size maximum, a publishAt/UUID tie-breaker, and narrowly selected user/category/media fields. Count and rows share a RepeatableRead snapshot. Dashboard counts and recent events also share a snapshot. No per-row lookup is issued. Event descriptions are included in lists for card summaries. Case-insensitive title search uses `contains`; at large scale add PostgreSQL pg_trgm + a GIN index after measuring. Offset pagination favors a simple page UI; use cursors for very large datasets.

Categories are fetched once and assembled in O(n) with a map. Partial unique indexes enforce case-insensitive root/sibling names, including NULL parent roots. API categories are append-only: a new UUID may reference an existing parent, making cycles impossible through supported APIs. A database trigger also rejects cycles for direct SQL/reparenting; it serializes category writes with a transaction advisory lock. Category filters use exact category IDs. Recursive UI rendering may require virtualization for exceptionally deep or large trees.

## Filesystem and transactions

Images are bounded in memory and inspected by file signature before writes. File names are UUIDs. Original names are metadata only. Paths are resolved from a fixed root and guarded against traversal. Files never have a static public mount. Media access uses the event's current visibility and no-store caching.

Create persists Event and EventMedia atomically; failures directly remove saved files even when the database is unavailable, queueing unsuccessful removals for retry where possible. If both storage deletion and the database fail, the generated file keys are logged for operator recovery. Permanent delete locks the event, requires deletedAt, enqueues FileCleanup rows and cascades EventMedia deletion in one transaction. After commit, cleanup removes files idempotently; ENOENT counts as success. Failures are logged without paths or payloads and kept for retries. The server drains up to 100 oldest jobs at startup and every minute; `npm run media:cleanup` also drains one batch. This timer is unrelated to publishing. A crash during file creation before its DB transaction can leave an orphan; a production object store should use staged uploads/lifecycle expiry or a reconciliation job. This limitation is not a transactional rollback guarantee.

## Deployment boundary

This implementation targets one API instance and one persistent local filesystem. Rate limits are process-local and Socket.IO room emission is process-local. Multiple API instances need a shared Socket.IO adapter, shared rate-limit store and shared object storage. Session correctness remains in PostgreSQL. For multi-instance revocation delivery, a transactional notification outbox is preferable to only after-commit emission. Reverse proxies must strip untrusted forwarded headers; TRUST_PROXY is an exact hop count. TLS, secrets management, backup policies and monitoring belong to deployment configuration. The supplied Compose setup is development-only and intentionally seeds demo accounts.

## Dependency maintenance

The lock file pins the executed dependency graph. Validation and signature inspection use patched Zod 4 and file-type 21. Prisma remains on 6.19.2 for its established JavaScript client/migration workflow. Its development-only config dependencies have explicit patched deepmerge-ts/effect overrides; CLI validation, migration, seeding and client generation are verified with those overrides. Vitest is on the patched 4.x line. The API Docker stage prunes developer tooling, while dedicated migration and seed jobs retain it. Review overrides when upgrading Prisma.
