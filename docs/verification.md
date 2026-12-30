# Verification

Checked on 30 December 2026 on macOS ARM64 with Node.js 20.20.2, npm, PostgreSQL 16, Chrome and Playwright WebKit. The checks used an isolated local database cluster and separate upload storage. No user sessions or browser test fixtures are included in the database snapshot.

| Area | Result |
|---|---|
| Unit tests | 13 passed, including time conversion, DST boundaries, category assembly and storage checks |
| Integration tests | 33 passed against a dedicated PostgreSQL database |
| Database | Prisma schema validation, migration, repeat deployment, seed and SQL restore passed |
| Snapshot | 3 demo accounts, 13 categories, 6 events, 6 matching images and 0 sessions |
| API collection | 22 requests and 22 assertions passed locally with the Postman CLI |
| Swagger UI | Executing the login endpoint in Chrome returned 200 |
| Code quality | Backend and frontend ESLint, backend Prettier and frontend production build passed |
| Session replacement | WebKit → Chrome and Chrome → WebKit both displayed the session-ended dialog in the old browser within four seconds |
| User workflow | WebKit created a waiting event with two photos. Chrome could browse published photos with the old cookie and could not see the future event in the public list |
| Timezones | The 10:00 Asia/Kolkata schedule appeared at 23:30 on the previous day in New York and at 04:30 UTC |
| Administration | Filtered waiting events, inspected filenames, cancelled deletion, confirmed deletion, restored, deleted permanently, added a nested category and signed out |
| Layout | Reviewed desktop, 375px event management and 360px category views |

Backend coverage also includes simultaneous logins, rejection of stale tokens, CSRF, failed-login throttling, ownership, invalid input, exact publication time, ten photos with one exactly 5 MiB, oversized and malformed uploads, public and private media, category uniqueness, filtering and cleanup retries.

The WebKit run used the browser engine through Playwright. The native Safari application was not tested. Docker was unavailable on the host, so the Compose startup remains unverified. Follow the [README](../README.md) to repeat setup, automated checks and the two-browser scenario.
