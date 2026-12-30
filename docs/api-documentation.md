# API reference

The interactive contract is at http://localhost:4000/api-docs. Download JSON at `/api-docs/openapi.json`. The contract includes bodies, constraints, parameters, success schemas, examples, error responses and authentication.

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Public | Authenticate and replace the active session |
| `POST` | `/api/v1/auth/logout` | Private | Revoke the current session |
| `GET` | `/api/v1/auth/me` | Private | Get the current user |
| `POST` | `/api/v1/events` | Private | Create a scheduled event with photos |
| `GET` | `/api/v1/events` | Public | List published events |
| `GET` | `/api/v1/events/my-events` | Private | List all owned events |
| `GET` | `/api/v1/admin/events` | Admin | List and filter all events |
| `GET` | `/api/v1/events/:eventId` | Public/owner/admin | Get event details |
| `DELETE` | `/api/v1/events/:eventId` | Private owner | Soft-delete event |
| `GET` | `/api/v1/admin/events/:eventId` | Admin | Get event details |
| `DELETE` | `/api/v1/admin/events/:eventId` | Admin | Soft-delete event |
| `DELETE` | `/api/v1/admin/events/:eventId/permanent` | Admin | Permanently delete a soft-deleted event and queue media cleanup |
| `PATCH` | `/api/v1/admin/events/:eventId/restore` | Admin | Restore event with visibility derived from publish time |
| `GET` | `/api/v1/categories` | Public | Get the nested category tree |
| `GET` | `/api/v1/categories/:categoryId` | Public | Get category details |
| `GET` | `/api/v1/admin/categories` | Admin | Get the nested category tree |
| `GET` | `/api/v1/admin/categories/:categoryId` | Admin | Get category details |
| `POST` | `/api/v1/admin/categories` | Admin | Create a root category or subcategory |
| `GET` | `/api/v1/admin/dashboard/stats` | Admin | Get dashboard counts and five recent events |
| `GET` | `/api/v1/media/:mediaId` | Public/owner/admin | Stream visible event media |
| `GET` | `/api/v1/health` | Public | Check application and database readiness |

`GET /api-docs` serves Swagger UI. `GET /api-docs/openapi.json` serves its OpenAPI document.

Success: `{ "success": true, "message": "…", "data": {} }`. Lists add `{ "pagination": { "page": 1, "limit": 10, "total": 12, "totalPages": 2 } }`. Errors: `{ "success": false, "message": "…", "code": "VALIDATION_ERROR", "errors": [{ "field": "title", "message": "…" }], "requestId": "…" }`.

Browser writes send credentials, a trusted Origin and `X-CSRF-Protection: 1`. Login returns an HttpOnly cookie. Postman login sends `X-Auth-Mode: bearer` and saves `data.accessToken`; later requests send `Authorization: Bearer {{accessToken}}`. The token is deliberately returned only in explicit non-browser bearer mode. Never persist it in browser localStorage.

Public listings always exclude waiting and deleted events. Detail and image routes return 404 when a resource is hidden, except for the owner or an administrator. On these two routes a stale browser cookie has anonymous access. An explicitly supplied invalid bearer token gets 401. Owner listings include all owned statuses.

Pagination is 1-based, limit 1–100, ordered by publish time then UUID. `sort=asc|desc`, `search`, exact `categoryId`, and IANA `timezone` are accepted; unknown list parameters are rejected. Admin lists add `status=all|published|waiting|deleted`. Category filters match the selected category itself, not descendants.

Creation uses multipart form data with `title`, `description`, `categoryId`, `publishDate` (YYYY-MM-DD), `publishTime` (HH:mm), `timezone`, and optional repeated `photos` (up to 10). Actual image signatures must be JPEG/PNG/WebP; maximum 5 MB each. A past publish time publishes immediately. DST gaps and overlaps return 422.

Soft deletion retains files. Permanent deletion requires a prior soft deletion; failure returns 409. Files are removed after commit with durable retry jobs. Restore derives the status from the current UTC instant.

Socket.IO authenticates the same cookie (or explicit `auth.token` for non-browser clients). It assigns a verified session room; there is no client room-join API. `session:revoked` carries `{code:"SESSION_REVOKED",message:"…"}` followed by disconnection. HTTP checks remain authoritative.
