---
name: create-backend-route
description: Use when adding a new HTTP route to `apps/api` — a Hono handler in `src/handlers/` wired into a router in `src/routers/`. Covers OpenAPI prose and access footers, auth order, validation, pre-checks, relations and the integration tests a route needs. Triggers on "add a route", "create an endpoint", "new handler in apps/api". Skip for tweaks to existing handlers that don't introduce a new route.
---

# create-backend-route

Read `apps/api/src/handlers/create-media-handler.ts` (a mutation) and `list-my-feed-handler.ts` (a paginated read) first: they show the file layout, `describeRoute`, the `validate*`/`checkX()` middlewares, `c.ok`/`c.fail` and offset pagination. Lint and `__integration-tests__/openapi.test.ts` catch the mechanical parts (auditing, raw responses, tags, footers, path params). This skill covers the judgment.

## OpenAPI prose

The request side of the spec is generated from the validating middlewares, so document fields on the schema: `.meta({ description, example })` on every field, realistic and varied examples. List **every** `c.fail` the route can emit, from the handler, its helpers and its middlewares, in `getOpenApiResponses`, and nothing else: `withAuth` → 401/403, `checkX()` → its 404 plus a 422 for a malformed ID, `validate*` → 422, `rateLimit` → 429. Public and `withOptionalAuth` routes carry no 401/403 unless the handler fails with them itself.

Write for the API consumer, in American English and the present tense. Address the caller as **you**; another user is "the user". No contractions, in descriptions and in `errors.ts` messages. Write **ID** in uppercase. Backtick enum values and field names. Describe effects, never the machinery (tables, transactions, S3, Redis, Meilisearch, queues).

- **Summary**: verb first, sentence case, no period, at most 7 words. Caller-scoped routes say "my" (`"List my library"`), another user's "a user's". ✅ `"Set the main cover"` ❌ `"Create a new media"`.
- **Description**: 1–3 sentences; the first verb mirrors the summary (Get → "Returns …", List → "Lists …", Create → "Creates …"). Mention a list's order ("newest first") and limits the caller sees. On an optional-auth route, say what signed-in viewers also get.
- **2xx response**: a noun phrase with a period: `"The group."`, `"Group created."`.
- **Errors**: one sentence per status from the caller's side, several causes joined with ", or ". 404 by path ID: `"No group with the given ID exists."` 422 in this order: `"The provided ID is not a valid UUID"`, `"the query parameters failed validation"`, `"the request body failed validation"`, then the route's own cases. A conflict with the resource's state is a 409; an action the caller may never take (on themselves, on someone else's resource) is a 403.
- **Fields**: `"The ID of the group."`, booleans `"Whether …"`, timestamps `"When …"`, counts `"The number of …"`, nullable ones end with `", if any."`.
- **Deletions**: promise "can be restored later" only when a restore route exists.

The description ends with a blank line and exactly one access footer, derived from the route's real checks and `packages/permissions/src/rules.ts`:

| Route                                                         | Footer                                                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| public                                                        | `**Authentication:** none.`                                                                                         |
| `withOptionalAuth`                                            | `**Authentication:** optional.`                                                                                     |
| `withAuth()`                                                  | `**Authentication:** signed-in user.`                                                                               |
| `withAuth("x.y")` on global roles                             | `**Required roles:** uploader, admin.` (lowercase, in the order uploader intern, uploader, moderator, admin)        |
| depends on the resource (owner, author, group permission)     | `**Required access:** the owner of the list.`                                                                       |

## Auth

- `withAuth(path)` enforces a static permission; target-dependent ones (`group.manageMembers`, `user.ban`) use `c.var.can("x.y", target)` or an `authorize-*` middleware.
- Check the caller's rights **before** loading the target when the rule allows it, so a caller without the right gets 403 and learns nothing about the ID (`authorize-user-middleware.ts` runs before `checkUser`).
- If no existing permission fits, ask the user: permissions are shared with the web app.

## Handler body

- Validate with the project's middlewares (`validateJson`, `validateFormData` only when a `File` is sent, `validateQuery`, `checkX()`, `validateParam`). Resolve what the handler needs in the schema's `.transform` rather than re-checking it in the handler. A field with a fallback is `.default(x).catch(x)`.
- Reuse schemas from `apps/api/src/utils/schemas.ts` and `@taiyomoe/schemas`; hoist a schema you would otherwise copy.
- Wrap multi-statement writes in `withTransaction` (a single-row toggle may skip it).
- Pre-check referenced IDs, conflicts on natural keys and the target's existence, and fail with a precise code instead of a constraint exception. Add a code to `errors.ts` when none fits.
- `c.var.log.set({ media: { id } })` as identities become known; never log bodies, secrets or PII.
- Detail routes embed cheap 1:N relations; list routes return a slim projection; unbounded collections (chapters, comments, history) get their own paginated sub-route. No `?include=` until a caller needs it.

## Integration tests

Tests live in `src/__integration-tests__/<resource>/` and hit real Postgres, S3 and Meilisearch; no mocks. Import `test` from `../setup`: each test gets a fresh database cloned from a template built from the migrations and `packages/db/src/fixtures`, its own bucket and index name, and `{ app, services }`. Read dependencies from `services` (`db`, `storage`, `meili`, `cache`), never by importing clients. Nothing needs cleaning up.

Helpers: `signInAs(services, { role?, banned? })`, `api(app, path, { method, headers, json, form })`, the `seed*` builders in `helpers/seed.ts`, `tinyPng`/`tinyGif`/`invalidImage`/`fakeImageOfSize` in `helpers/fixtures.ts`, `waitForMediaDoc` for search (indexing is async; triggers enqueue and `withTransaction` drains).

Cover:

- With `withAuth`: 401 without a cookie, 403 banned, 403 for a role too weak (when more than `USER` is needed), and one representative 422. Don't enumerate zod rules.
- The happy path, asserting the end state on every surface the route touches (rows, objects).
- One test per `c.fail` code the spec declares.
- For a transactional route that uploads: force a failure after the upload and assert no row and no object leaked.

Fixtures are already in the database, so compare count deltas, not absolute counts. Narrow the envelope before reading `data`: `if (!res.body.success) throw new Error(JSON.stringify(res.body))`.
