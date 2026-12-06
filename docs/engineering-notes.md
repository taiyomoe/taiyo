# Engineering notes

Backend and infrastructure rationale that would otherwise live in source
comments. See `packages/ui/STYLEX.md` for UI/StyleX and `apps/web/AGENTS.md`
for the web app.

## `GET /chapters/latest` must be mounted before `getChapterHandler`

`apps/api/src/routers/chapters-router.ts` registers
`listLatestChaptersHandler` as its first `.route("/", …)` call, above
`getChapterHandler`, and `GET /chapters/review-queue` sits between them for the
same reason. The ordering is load-bearing: `getChapterHandler`
registers `GET /:id`, so if it were registered first a request to
`GET /chapters/latest` would match `/:id` with `id = "latest"` and
`checkChapter()` would reject it with a 422 "not a valid UUID" before the
latest-chapters handler ever ran.

Nothing in the type system or the linter protects this. A future cleanup that
sorts the imports and the `.route(...)` calls alphabetically would silently
break the route. The only thing that catches a regression is the integration
test `apps/api/src/__integration-tests__/chapters/list-latest-chapters.test.ts`.

## Every chapter read filters on `status`

A chapter is created before its pages are uploaded. One that publishes directly
starts as `UPLOADING`, and the worker turns it into `PUBLISHED` when it attaches
the processed pages. One uploaded by someone who cannot publish directly starts
as `PENDING` and stays that way, with its pages, until a reviewer approves it;
the review queue only lists those whose pages are ready. A rejected one keeps
its row with `pages = null`. None of them may surface anywhere public: not in
search, the latest feeds, a media's chapter list, reading progress or any count.
The hourly maintenance job deletes `UPLOADING` and `PENDING` chapters that still
have no pages after `staleUploadReapHours`.

`checkChapter()` fails closed and only loads published chapters unless a route
passes `{ unpublished: true }`, which the submitter's and reviewers' routes do
before running the `chapter.view` check. Queries that join or count `chapters`
directly have no such default and must add `status = 'PUBLISHED'` themselves;
the search document builder in `packages/search` is one of them.

`apps/api/src/__integration-tests__/chapter-review/unpublished-visibility.test.ts`
seeds pending, rejected and uploading chapters and checks every public read
path for them. A new
endpoint that reads chapters belongs in that test.

## Media edits are compared in one canonical form

`PATCH /medias/:id` and media suggestions both go through
`apps/api/src/utils/media-edit.ts`, and `POST /medias` runs the same
`checkMediaEdit`.
`readMediaEdits` reads a media in the same shape the request schema accepts, and
`normalizeMediaEdit` puts both sides in a canonical form before `diffMediaEdit`
compares them: titles main first, then by language in the order given, synopsis
entries trimmed and empty ones dropped, staff credits sorted and deduplicated,
dates as UTC ISO strings. Only the fields that differ are stored in a suggestion
or written to the media.

The canonical form, `sameValue`, the title rules and the link schema live in
`packages/schemas/src/media-edit.ts`, which has no database code, so the web
form uses the very same functions: `sameField` in
`apps/web/src/features/media-suggestions/lib/media-edit-model.ts` normalizes
what it would send and compares it the way the API will, so it only sends the
fields the user touched. A field added to the edit shape needs its treatment in
that module, or every suggestion will report it as changed and conflict
detection will flag it on every pending suggestion.

## The two chapter feeds share one row shape

`GET /chapters/latest` and `GET /users/me/feed` return the same row shape, so
the web client can render one component for both. The shape is defined once as
`chapterFeedItemSchema` in `apps/api/src/utils/schemas.ts`, and both handlers
select exactly those columns — a divergence between the two responses is a
design decision, not something to introduce by accident.

Both feeds read the media's main title with a correlated scalar subquery
(`titles` where `isMainTitle`) rather than a join. A join would be wrong twice
over: an inner join silently drops a chapter whose media has no live main
title, and because nothing in the schema enforces at most one main title per
media, a join could emit a chapter twice and corrupt pagination. The subquery
yields exactly one nullable value per chapter.

Both feeds also order by `(createdAt desc, id desc)`. The `id` tiebreak is
what makes offset pagination safe when two chapters share a `createdAt` to the
millisecond — which is the normal case for a batch upload, and for the seeded
data.

## Images go through `putImage`

Every stored image (covers, banners, staff images) is written by `putImage` in
`apps/api/src/image-store.ts`. It transcodes the upload (`gif` stays an
animated `gif`; everything else becomes a `jpg`, auto-rotated and stripped of
metadata), builds the S3 key from the resulting extension, uploads it, and
returns `{ key, extension }`. Callers store what it returns rather than
re-deriving either value, so a row's key and extension cannot drift apart.

`checkImages` only validates (size limit, magic-byte type check) so that bad
uploads fail with `IMAGE_TOO_LARGE` / `INVALID_IMAGE` before the handler runs.
Transcoding happens inside the request's transaction.

Object keys are built only by `@taiyomoe/s3` (`packages/s3/src/keys.ts`):
code that sweeps a prefix (the worker's `staging/` expiry rule, deleting a
media, discarding a half-imported MangaDex chapter) depends on that layout.
Covers and banners live at `medias/{mediaId}/{covers|banners}/{id}.{ext}` and
persist `extension` (check-constrained to `{'jpg', 'gif'}`) so `getCoverUrl` /
`getBannerUrl` can rebuild the URL. Staff images get a fresh key per upload,
`staffs/{staffId}/{uuid}.{ext}`, stored whole in `staffs.image`. Responses
expose URLs (`url`, `imageUrl`), never keys. Avatars are the exception:
`users.image` holds a full URL, since Discord and Google sign-ins store theirs
there; `getOwnedAvatarKey` recognizes the ones uploaded to the bucket.

Code reaches the bucket through the `storage` dependency (`createStorage`).
`storage.deleteKeys` never throws: it batches by 1000, logs what it could not
delete and returns those keys, because every caller deletes objects whose rows
are already gone or rolled back.

`putImage` must run inside `withTransaction`; its deps require the
`afterCommit` / `onRollback` hooks the middleware provides:

- **Rollback** deletes every object the request uploaded.
- **A replacement** (`replaces: oldKey`) deletes the old object only after
  commit. Writing each upload to a fresh key is what makes this safe: a rolled
  back replacement never touches the image the unchanged row still points to.

## `apps/api`'s response types are load-bearing for `apps/web`

`apps/web` talks to `apps/api` through Hono RPC (`hc<AppType>()` in
`apps/web/src/lib/api.ts`). `hc` derives the client's request and response
types from the app's inferred `Schema`, which is assembled from two things
only: the `TypedResponse` each handler returns, and the `Input` generic each
middleware in a route's chain declares. Neither is something the API gets for
free — both are spelled out deliberately, and both degrade silently when
removed.

### `ok` and `fail` must keep returning `Response & TypedResponse<…>`

`apps/api/src/middlewares/context-middleware.ts` declares `AppContext.ok` and
`AppContext.fail` as returning `Response & TypedResponse<JSONParsed<T>, S,
"json">` — the same intersection Hono's own `c.json()` returns. The two halves
each do a job:

- The `TypedResponse` half is what `hc` reads. Every one of the API's handlers
  returns `c.ok(…)` / `c.fail(…)` rather than `c.json(…)` directly, so if these
  two signatures say `Response`, **every route in the app infers as `Response`
  and the entire generated client collapses to `any`**.
- The `Response` half is what keeps the rest of the app compiling. Roughly
  twenty `check-*` / `require-*` / `validate-*` middlewares, plus `app.notFound`
  and the `onError` handler, sit in positions Hono types as returning
  `Response`. Declaring the return as a bare `TypedResponse` breaks all of them
  at once.

`JSONParsed<T>` is applied for the same reason Hono applies it: the client
receives whatever survived `JSON.stringify`, so a `Date` column must surface as
`string` on the client, not as `Date`. Without it the client would be typed
confidently and wrongly.

`ok` is declared as an overload pair rather than one signature with an optional
`meta`, so that paginated routes get `meta` as a required, precisely-typed
property and unpaginated routes get no `meta` key at all. An overloaded
signature cannot be satisfied by an arrow-function expression, which is why the
two assignments in the middleware body carry
`as AppContext["ok"]` / `as AppContext["fail"]` casts. The casts are over the
_signature_, not over any value — the implementations still call `c.json(…)`
and are unchanged at runtime.

`200 | 201` is the status for `ok` because the implementation picks it from the
request method at runtime (`c.req.method === "POST" ? 201 : 200`). `fail`'s
status is computed per error code from `apps/api/src/utils/errors.ts`, which is
declared `as const`; that is what makes `(typeof errors)[C]["code"]` resolve to
a literal status rather than `number`.

**Nothing in `apps/api`'s own test suite fails if any of this is simplified
away.** The integration tests assert on runtime JSON, which does not change.
The only symptom is that `apps/web` quietly stops being type-checked against
the API. This is the single highest-value thing to guard when reviewing changes
to `context-middleware.ts`.

### The validators' third generic, and why query and param are typed loosely

`validate-json-middleware.ts`, `validate-query-middleware.ts` and
`validate-param-middleware.ts` pass `createMiddleware`'s third generic
(`I extends Input`) in addition to the `Env` generic. That generic is the only
hook `hc` reads request types from — it is the same mechanism
`@hono/zod-validator` uses. Without it the client accepts any request shape.

The three are not typed the same way, on purpose:

- **JSON** declares `{ in: { json: z.input<TSchema> }; out: { json:
  z.output<TSchema> } }`. Hono types `ValidationTargets.json` as `any`, so a
  Zod input type can be declared there without fighting a constraint. JSON
  bodies are therefore fully typed on the client.
- **Query** declares `in` as `Record<string, string | string[]>` and **param**
  as `Record<string, string>` — Hono's own target types, not `z.input`.
  `ValidationTargets.query` is `Record<string, string | string[]>`, and these
  schemas coerce (`page` and `perPage` arrive as strings and parse to numbers),
  so a coercing schema's `z.input` does not satisfy the constraint and the
  build fails.

The consequence is a deliberate asymmetry: **responses and JSON bodies are
fully typed on the client; query-string keys and path params are not.** That is
most of the value for a fraction of the fight. If the loose typing becomes
painful, the fix is to split each query schema into a string-shaped input schema
plus an explicit coercion step — not to weaken the constraint.

`validate-form-data-middleware.ts` is deliberately left without the generic.
Multipart bodies here include nested arrays containing `File`s, which do not fit
`ValidationTargets.form`. Those endpoints keep working at runtime and stay
untyped on the client.

### `z.coerce.*` fields are unchecked on the client, even inside JSON bodies

Zod 4 types `z.coerce.number()`'s **input** as `unknown` — coercion exists
precisely to accept whatever arrives. `paginationQuerySchema` in
`@taiyomoe/schemas` builds `page` and `perPage` that way, and
`searchMediasInputSchema` spreads it in, so on the RPC client
`api.medias.search.$post({ json: { page: "nonsense" } })` **type-checks** even
though the rest of the body does not: `q: 123`, an unknown `filter` operator and
a bad `sort.field` are all rejected at compile time.

This is the same coercion problem that forces query strings to be typed loosely,
surfacing inside a JSON body. It is narrow — it affects exactly the
`z.coerce`-built fields, which today means pagination — and no client generator
that honours Zod's declared input types would do better. The fix, if it matters,
is the same one: a string-shaped input schema plus an explicit coercion step,
rather than `z.coerce` in the schema the client is derived from.

## Search freshness lives in Postgres, not in handlers

A media document (see `CONTEXT.md`) is built by `getMediaDocument` from seven
tables: `medias`, `titles`, `covers`, `mediaStaffs` + `staffs`, `chapters`,
`userLibraryEntries` and `mediaRatingStats`. Handlers do not sync search. Row-level triggers on those
tables (migration `add-search-outbox`) append the affected mediaIds to
`searchOutbox` inside the writing transaction, and `drainSearchOutbox`
rebuilds them:

- `withTransaction` drains up to 100 rows right after every commit, waiting at
  most 2 s for Meilisearch to apply each push.
- The worker's `search-maintenance` queue drains everything every minute, so a
  drain that failed is retried rather than lost: Meilisearch down, a process
  crash, a push still pending at the timeout, or a task Meilisearch accepted and
  then failed. A drain removes rows only once their push succeeded.
- The forced reindex route enqueues its media and drains only that media's
  rows (`mediaIds`), so a backlog never runs inside an admin's request.

A staff update or delete enqueues every media that credits the staff, through
`mediaStaffs`. A chapter moved between medias enqueues both.

The triggers are deliberately coarse — any row change enqueues — so a new
document field read from an already-watched table needs no migration. A field
read from a **new** table does: add a trigger for it in the same change, or the
field goes stale silently. `search-outbox/triggers.test.ts` lists the watched
tables.

Two invariants keep the drain correct, and both are easy to break while
"simplifying" `drain-search-outbox.ts`:

- **Rows are deleted only after the push, in the claiming transaction.** A
  row's visibility implies its write committed, so a claimed row is always
  rebuilt from data that includes the change; a new write during the push
  inserts a new row that the next drain picks up. Upserting into a unique
  `mediaId` instead would let that write be absorbed by a row already being
  drained. "After the push" means after Meilisearch reports the task
  `succeeded`, not after it enqueued it.
- **Each mediaId is advisory-locked from build to push.** Two drainers holding
  rows for the same media otherwise race, and the one that read older data can
  push last.

`initMediasIndex`, the full rebuild, does not push documents itself: it
enqueues every live media and drains the outbox, so it keeps both invariants
and can run while other drains do. A rebuild that fails leaves its rows for the
worker.

### Popularity signals

`libraryCount` and `chapterCount` are derived at document-build time, not
stored on `medias`. They are sortable, filterable and displayed attributes in
`init-medias-index.ts`, and `mediaSortSchema` exposes them as public sort
fields, so "popular" and "most chapters" browse orderings read straight off
them. A bookmark therefore rebuilds the whole document to change one integer;
that is accepted while bookmark volume is low. When it becomes hot, prefer a
partial Meilisearch update (`updateDocuments` with just `{ id, libraryCount }`)
for `userLibraryEntries` rows over a slower schedule. Ratings are in the same
position: every rating write updates `mediaRatingStats`, whose trigger rebuilds
the whole document to change `ratingCount`, `ratingAverage` and `ratingScore`.

### Rating score

The "Top rated" sort orders by `ratingScore`, a Bayesian average rather than
the plain mean, so a title with two 10s does not outrank one with three hundred
9s:

```
score = (m × C + sum) / (m + count)
```

`count` and `sum` are the media's number of ratings and the sum of their
scores, read from `mediaRatingStats`. `C` (`config.ratings.priorMean`, 7) is
the score a title is assumed to have before anyone rates it, and `m`
(`config.ratings.priorWeight`, 25) is how many ratings that assumption is worth:
each title scores as if it already had 25 ratings of 7. A new title starts at 7
and moves toward its own mean as ratings arrive; with 25 ratings, it sits
halfway. Raise `m` when brigading a small title becomes a problem, and move `C`
toward the site-wide mean once there is enough data to know it. Changing either
needs a search reindex (`initMediasIndex`) since the score is stored in the
documents; `getRatingScore` in `@taiyomoe/config` is the only implementation.

The community average shown on the media page is the plain mean, `sum / count`,
and is hidden until the title has `config.ratings.minCountForAverage` (5)
ratings; below that the page shows "Not enough ratings".

`mediaRatingStats` is its own table rather than columns on `medias` for two
reasons: `medias` has a `set_updated_at` trigger, so every rating would touch
the media's `updatedAt`, and every rating would contend for the lock on the
media row that edits and merges also take. Its writes are relative increments
(`"ratingCount" + 1`) on a row inserted on first use, never a read-modify-write
in JavaScript, so concurrent ratings serialise on the row lock and never lose
an update. CHECK constraints keep the totals coherent, and `scoreCounts` is an
`integer[]` with index 0 counting 1s.

Rating and review writes still take a `FOR KEY SHARE` lock on the media row
(`checkMedia({ lockForWrite: true })`). Edits don't conflict with it, but a
merge's `FOR UPDATE` does, so a write to the duplicate waits for the merge and
then finds the media deleted, rather than landing on it after its ratings and
reviews were moved, or deadlocking against `mergeRatings`.

### Reviews

A review needs its author's rating, and the two are written by separate
endpoints, so the invariant is held with row locks: `PUT /medias/{id}/review`
reads the rating `FOR NO KEY UPDATE`, and `DELETE /medias/{id}/rating` reads it
`FOR UPDATE` before looking for a review. The review write takes the stronger
lock so two first submissions queue behind each other: with a shared lock both
would find no review and the second insert would hit the unique index. A rating delete that finds a live
review fails with `RATING_HAS_REVIEW` unless it is sent with `withReview=true`,
which soft-deletes the review in the same transaction; the web app asks before
sending it. A review whose rating is gone anyway (a merge, a race this misses)
is left out of the media's list rather than shown without a score.

The body is plain text, normalized by `normalizeReviewBody` in
`@taiyomoe/schemas/review-body`, which the API and the composer's counter
share. The minimum (`config.reviews.minBodyLength`) counts code points without
the invisible ones that pad a body out; the maximum counts code points, as
Postgres' `char_length` does. The CHECK on `mediaReviews.body` repeats both
limits, so changing them in config needs a migration.

Lists page by keyset: the cursor holds the sort key (helpful count or score),
the creation time and the ID, and ties always break newest first. The partial
indexes on `mediaId` cover the helpful and newest sorts; the score sorts join
`mediaRatings` and are fine at the size a title's reviews reach. A banned
author's reviews are hidden from lists, not deleted, so lifting the ban brings
them back.

### Known gap

Full search (`POST /medias/search`) defaults to the caller's content ratings: the
signed-in user's setting, else the default setting. Quick search and the chapter
feeds default to the default setting, and an explicit filter always wins.

What remains open is popularity: `libraryCount` and `chapterCount` are global,
so "popular" orderings rank across all ratings even when results are filtered.
Decide whether to compute them per audience — a globally ranked NSFW title
surfacing on a filtered browse page is the failure mode.

## Background jobs are declared once

Each job the worker runs is one `defineJob` declaration (`@taiyomoe/queue`): its queue, BullMQ
job name, optional schedule, and run. The chapter upload and MangaDex sync jobs, which the API
enqueues, live in `packages/queue` with their run and their producer options; the maintenance
jobs live in `apps/worker/src/jobs.ts`, whose `JOBS` list is everything the worker starts and
schedules. Queue and job names are what deployed producers and workers match on: renaming one
strands the jobs already queued under it.

A run receives `ctx.isFinalAttempt`, computed from the attempts its queue adds jobs with, so it
only records a failure (a task or sync marked FAILED) once BullMQ will not retry. A job with an
`audit` is audited once per run, as a success or a failure, by `startJobs`; a maintenance job
audits what it changed itself.

## Notifications

Every notification the API writes goes through `notify` in
`apps/api/src/utils/notifications/notify.ts`. It skips the signed-in user (nobody hears of
their own actions) and recipients who turned the type off in their settings, gathers follows
and upvotes per target, and registers the inbox publish with `afterCommit` itself. It throws
outside a transaction: the gathering takes an advisory lock that only lasts until the
transaction ends, and a publish before commit would tell inboxes about rows they cannot read
yet. The worker's writers (chapter fan-out, achievements, ranking closures) live in
`@taiyomoe/queue` and publish once their own transaction commits.

Report rewards are not a notification concern: `settleReports`
(`apps/api/src/utils/report-outcomes.ts`) credits `config.reports.rewardPoints` to the
reporter of each resolved report and puts the points in the notification.

Push messages and emails link to the web app through `webPaths` (`@taiyomoe/config/web-paths`),
since the worker cannot import the web app's typed router. `apps/web/src/lib/__tests__/web-paths.test.ts`
builds each path again with `linkOptions`, so renaming a route or a search param fails its type
check or its assertion. On the web, `apps/web/src/features/notifications/lib/notification-kinds.tsx`
holds each type's icon, label, text and link in one record typed over every notification type.

The achievement names in `packages/queue/src/push-texts.ts` repeat the web app's messages: the
worker's image leaves `apps/web` out, so it cannot read them. `push-texts.test.ts` fails when
they drift apart.

## Deleting an account frees its username and email

`deleteAccountData` in `apps/api/src/utils/account-deletion.ts` deletes the
user row, so the username, display name, email and `normalizedEmail` are free
for anyone to take right after. We decided not to keep a tombstone of them.

- **Why it is safe.** Only a signed-in user can delete their account, and a ban
  revokes every session and refuses new ones, so a banned user cannot delete
  their account to come back with a clean slate under the same email.
  Re-registering the email of a deleted account starts a brand new account with
  none of the old data.
- **What a tombstone would cost.** Keeping the email, even hashed, is personal
  data kept after a deletion request, with a retention period to justify. Keeping
  the username would block a name for ever on behalf of nobody.
- **What a reused name can mislead.** Comments of the deleted account have no
  author and read as deleted, notifications drop actors that are gone, and
  everything credited to someone else moved to the "Deleted user" account
  (`DELETED_USER_ID`). Nothing that stays on the site still points at the old
  username, so a newcomer who takes it inherits no history. Audit log entries
  keep the old user ID, which no new account can get.

Revisit this if bans start being evaded through deletion, for example if banned
users can ever keep a session: then keep `normalizedEmail` of banned accounts
in a separate table, for the length of the ban.
