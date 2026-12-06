# Engineering notes

Backend rationale that no check enforces. Terms are defined in `CONTEXT.md`.

## Chapter reads filter on `status`

A chapter exists before its pages do (`UPLOADING`, `PENDING`, `SCHEDULED`), and a rejected one keeps its row. None of them may surface anywhere public: search, the latest feeds, a media's chapter list, reading progress or any count. `checkChapter()` fails closed (published only, unless a route passes `{ unpublished: true }` before its `chapter.view` check), but a query that joins or counts `chapters` directly has no default and must add `status = 'PUBLISHED'` itself. A new endpoint that reads chapters belongs in `apps/api/src/__integration-tests__/chapter-review/unpublished-visibility.test.ts`.

## Chapter feeds

- Read the media's main title with a correlated scalar subquery, not a join: nothing in the schema enforces one main title per media, so a join can drop a chapter or emit it twice and corrupt pagination.
- Order by `(createdAt desc, id desc)`. Batch uploads share a `createdAt` to the millisecond; the `id` tiebreak is what keeps offset pagination stable.

## Media edits

`PATCH /medias/:id`, suggestions and `POST /medias` compare edits in the canonical form of `packages/schemas/src/media-edit.ts`, which the web form also uses. A field added to the edit shape needs its treatment in `normalizeMediaEdit`, or every suggestion reports it as changed and conflicts with every pending suggestion.

## Images

Responses expose URLs (`url`, `imageUrl`), never object keys. Avatars are the exception in storage: `users.image` holds a full URL because Discord and Google sign-ins store theirs there; `getOwnedAvatarKey` recognises the ones in the bucket.

## RPC typing

Query strings and path params are typed loosely on the client on purpose: the schemas coerce (`page` arrives as a string), so a coercing schema's `z.input` cannot satisfy Hono's target types. The same applies to `z.coerce` fields inside JSON bodies (today only pagination). If that becomes painful, split the schema into a string-shaped input plus an explicit coercion step; do not weaken the constraint. Multipart bodies stay untyped.

## Search freshness

Handlers never sync search. Row-level triggers on the media document's source tables enqueue mediaIds into `searchOutbox`, and drains rebuild them (see `CONTEXT.md`). The triggers are coarse, so a new field read from an already-watched table needs no migration, but a field read from a **new** table needs a trigger in the same change or it goes stale silently (`search-outbox/triggers.test.ts` lists the watched tables).

Two invariants keep the drain correct, and both are easy to break while "simplifying" `drain-search-outbox.ts`:

- Rows are deleted only after Meilisearch reports the push `succeeded`, in the claiming transaction. Never upsert into a unique `mediaId`: a write landing during a push must create a new row for the next drain, not be absorbed by the row being drained.
- Each mediaId is advisory-locked from build to push, or two drainers race and the one that read older data pushes last.

## Ratings and reviews

- `ratingScore` is stored in the search documents, so changing `config.ratings.priorMean` or `priorWeight` needs a reindex (`initMediasIndex`). `getRatingScore` in `@taiyomoe/config` is the only implementation.
- `mediaRatingStats` is its own table so a rating neither touches the media's `updatedAt` nor contends for the media row lock that edits and merges take. Its writes are relative increments (`"ratingCount" + 1`), never a read-modify-write in JavaScript.
- Rating and review writes take `FOR KEY SHARE` on the media row (`checkMedia({ lockForWrite: true })`): edits don't conflict, but a merge's `FOR UPDATE` does, so a write to a duplicate waits for the merge and then finds it deleted.
- A review needs its author's rating, held with row locks across two endpoints: `PUT /medias/{id}/review` reads the rating `FOR NO KEY UPDATE` (so two first submissions queue instead of hitting the unique index) and `DELETE /medias/{id}/rating` reads it `FOR UPDATE`. A rating delete that finds a live review fails with `RATING_HAS_REVIEW` unless sent with `withReview=true`.

## Background jobs

Queue and job names are what deployed producers and workers match on: renaming one strands the jobs already queued under it.
