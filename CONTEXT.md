# Taiyō domain glossary

## Search

**Media document**: the denormalised record of one media in the Meilisearch `medias` index, built by `getMediaDocument`. A media with no live main title or main cover has none.

**Search outbox**: the `searchOutbox` rows of mediaIds whose media document may be stale. Postgres triggers write them in the same transaction as the change, so no write path can skip it.

**Drain**: rebuilding, or removing, the media documents of pending outbox rows. The API drains right after a commit; the worker drains every minute to retry what a failed drain left. A row is removed only once its document was pushed.

## Ratings and reviews

**Rating**: a user's 1–10 score for a media. Independent of the library: rating does not add to it, removing from it keeps the rating.

**Community average**: the plain mean of a media's ratings, shown once it has `config.ratings.minCountForAverage` of them. **Rating score**: the Bayesian average search sorts "Top rated" by.

**Review**: a user's plain-text opinion of a media. At most one live review per user and media, and it needs its author's rating, whose current value is the score shown on it. Deleting one (author or moderator) soft-deletes it, so reports keep it and the author can write a new one.

**Helpful vote**: a user marking someone else's review as helpful. There are no negative votes.

## Groups

**Owned / unowned group**: owned while at least one membership has the OWNER role. Groups created in bulk start unowned.

**Group membership**: a user's MEMBER or OWNER role in a group. The membership module locks the group row before reading roles, so concurrent changes serialise and an owned group never loses its last owner through a membership operation unless an admin does it (`canLoseOwner`). The permission check also runs inside the lock, so a manager whose rights were revoked a moment earlier is refused. Deleting the only owner's account cascades without the lock and leaves the group unowned, claimable again.

**Claim**: making the first owner of an unowned group, when an admin approves an ownership request. Two admins approving competing requests at once get one 201 and one 409, either `GROUP_ALREADY_OWNED` or `OWNERSHIP_REQUEST_NOT_PENDING` depending on timing; both are correct, and the integration test asserts only the invariant (exactly one OWNER).

**Transfer**: an owner making another member an owner and stepping down to MEMBER in one step.

Ownership is additive: it grants users extra rights over a group and its chapters and never takes access away from uploaders, moderators or admins. Across several groups credited on one chapter, rights are the union.

## Images

**Stored image**: an image written by `putImage` (covers, banners, staff images, avatars, profile banners). Always a `gif` (animated) or a `jpg`; the extension is decided while transcoding and stored with the row, never re-derived.

**Replacement**: storing a new image in place of an existing one. The new image gets a fresh key; the old object is deleted only once the transaction commits.

## Accounts

**Session**: the signed-in user, loaded once into the web app's query cache (`sessionQueryOptions`, `staleTime: "static"`). Components read it with `useSession()` / `useOptionalSession()`, loaders with `context.session`. A change to the signed-in user goes through `updateSession`. On the API side Better Auth keeps a copy of the user in every session, so profile columns are written through `apps/api/src/user-account.ts`, which rewrites the sessions after commit.

**Sign-in gate**: every page but the landing page, the auth pages and the legal pages needs a session; the pathless `_authed` route owns that rule.

**Account change**: sign-in or sign-out drops every cached query, resets per-account state kept outside the cache, and re-runs the router; sign-out first clears what must not outlive the account on the device (push subscription, offline chapters). A failure is reported and never blocks the change. All of it lives in `createAuthActions`, the only way the web app changes who is signed in.

**Auth error**: reported through a fixed message chosen from Better Auth's error code (or the 429 status). Server-provided error text is never shown.

## Audit

**Audit log**: one append-only row per action: actor, action, target, outcome (success, failure, denial) and origin. **Audited route**: one that passes `audited(action)`, recorded once the response is known.

**Actor**: the signed-in user, or `anonymous`. An admin impersonating a user is the actor, with the impersonated user in `impersonating`. Worker jobs act as named `system` actors.

## Rankings and achievements

**Credited chapter**: a chapter whose read earned page credit (time-gated, capped per day, once per chapter number of a media). Rankings, the chapters-read metric and reader levels count credited chapters, never raw reading history.

**Ranking period**: a UTC day, week (from Monday) or month. **Closure**: the worker writing an ended readers period and its top 10 with their rewards, achievements and notifications in one transaction keyed by (kind, startsAt), so a period pays once. Closures are immutable history.

**Achievement**: an entry of the catalog in `@taiyomoe/db/achievements`. A metric achievement is awarded in the transaction that moves its metric; a ranking achievement by a closure. A **streak** is consecutive closed days finished #1 by the same user.
