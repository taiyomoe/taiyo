# Taiyō domain glossary

## Search

**Media document**: the denormalised record of one media in the Meilisearch `medias` index, built by `getMediaDocument` from `medias`, `titles`, `covers`, `mediaStaffs` + `staffs`, `chapters`, `userLibraryEntries` and `mediaRatingStats`. A media with no live main title or main cover has no media document.

**Search outbox**: the `searchOutbox` table of mediaIds whose media document may be stale. Postgres triggers on the seven source tables write to it inside the same transaction as the change, so no write path can skip it. The only direct writers are the forced reindex route and the full rebuild of the index.

**Drain**: reading pending search outbox rows and rebuilding, or removing, each media document. The API drains right after a transaction commits; the worker drains on a schedule to retry anything a failed drain left behind. A row is only removed once its media document has been pushed.

**Search freshness**: the guarantee that a committed change to any source table reaches the media document, eventually and without relying on the code that made the change.

## Ratings

**Rating**: a user's score for a media, an integer from 1 to 10 in `mediaRatings`. It is independent of the library: rating a media does not add it to the library, and removing it from the library keeps the rating.

**Rating stats**: the `mediaRatingStats` row of a media, holding its rating count, the sum of its scores and how many ratings each score has. Every rating write changes it in the same transaction by a relative increment, so concurrent writes never lose a rating. A media nobody ever rated has no row.

**Community average**: the plain mean of a media's ratings, shown on the media page once it has `config.ratings.minCountForAverage` ratings.

**Rating score**: the Bayesian average a media is sorted by in search, so a few high ratings do not outrank many good ones. See [rating score](docs/engineering-notes.md#rating-score).

## Reviews

**Review**: a user's written opinion of a media, in plain text, in `mediaReviews`. A user has at most one live review per media, and a review needs its author's rating: the score shown on it is the author's current rating. Deleting a review, by its author or a moderator, soft-deletes it (`deletedAt`, `deleterId`), so its reports keep it and the author can write a new one. Reviews are public.

**Helpful vote**: a user marking someone else's review as helpful, in `mediaReviewVotes`. The review's `helpfulCount` changes in the same transaction by a relative increment. There are no negative votes.

**Review report**: a user flagging a review for moderators, in `mediaReviewReports`, with the reasons and statuses of comment reports. Removing a review as a moderator resolves its open reports.

## Groups

**Owned group / unowned group**: a group is owned while at least one `groupMemberships` row for it has the OWNER role, and unowned otherwise. Groups created in bulk start unowned.

**Group membership**: a user's MEMBER or OWNER role in a group. Every change to it goes through the group membership module (`apps/api/src/group-membership.ts`), which locks the group so an owned group never loses its last owner through a membership operation unless an admin makes it (`canLoseOwner` in `@taiyomoe/permissions`). Deleting the only owner's account is the other exception. Either way the group becomes unowned.

**Claim**: making the first owner of an unowned group, which happens when a moderator approves an ownership request. It fails if the group became owned in the meantime.

**Transfer**: an owner making another existing member an owner and stepping down to MEMBER in one step.

## Images

**Stored image**: a cover, banner or staff image, as written by `putImage`. It is always a `gif` (animated uploads) or a `jpg` (everything else); the extension is decided while transcoding and stored with the row, never re-derived.

**Replacement**: storing a new image in place of an existing one (today only staff images). The new image gets a fresh key; the old object is deleted only once the transaction commits.

## Accounts

**Session**: the signed-in user, as the web app's root route loads it into the query cache (`sessionQueryOptions`, `apps/web/src/lib/session.ts`). That is its only copy, kept with `staleTime: "static"` so it never refetches on its own: components read it with `useSession()` (`useOptionalSession()` where the visitor may be signed out) and loaders with `context.session`, which the root route reads from the cache on every navigation. A change to the signed-in user (settings, profile, account) goes through `updateSession`, which patches or reloads the cached session. On the API side, Better Auth keeps a copy of the user in every session, so the API writes the `users` columns through `apps/api/src/user-account.ts`, which rewrites the user's sessions once the transaction commits.

**Sign-in gate**: every page but the landing page (`/`), the auth pages and the legal pages needs a session. The pathless `_authed` route (`apps/web/src/routes/_authed/`) owns that rule: it sends a signed-out visitor to sign in with the page as `redirect`, and its children, including unknown addresses, can rely on a session.

**Account change**: an auth action that changes who is signed in (sign-in, sign-out) drops every cached query, the session included, resets the per-account state kept outside the cache (the reader-settings sync, the palette's recent entities), and re-runs the router; signing out first clears what must not outlive the account on this device (the push subscription, offline chapters). A failure is reported and never blocks the change. That rule lives in `createAuthActions` (`apps/web/src/lib/auth.ts`), the only module the web app uses to change who is signed in.

**Auth error**: a failed auth action, reported to the user through a fixed message chosen from Better Auth's error code (or the 429 status). Server-provided error text is never shown.

## Audit

**Audit log**: the `auditLogs` table, one row per action: who did it (the actor), what they did (an action from the catalogs in `@taiyomoe/audit`), to which resource (the target), whether it succeeded, failed or was denied, and from where (IP, user agent, request id). Rows are append-only: a trigger rejects UPDATE, DELETE and TRUNCATE. Each row keeps the whole wide event in `event`, and HyperDX receives the same event as a second copy.

**Audited route**: an API route that passes `audited(action)`. It records the action once the response is known, so failures and denials are logged along with successes. Every POST, PUT, PATCH and DELETE route must be audited; the `taiyo/require-audited-route` lint rule enforces it. Better Auth's routes are recorded by `auditAuthRequest`, as `authEndpoints` in `@taiyomoe/auth` describes them.

**Actor**: the signed-in user who made the request, or `anonymous` for a signed-out one. An admin impersonating a user is the actor of what they do, with the impersonated user kept in `impersonating`. Worker jobs act as named `system` actors.

**Activity log**: the admin dashboard page over the audit log. It searches with KQL, which `@taiyomoe/audit/query` parses and validates on both sides and the API compiles to SQL. It also has filter pills and Kibana-style date math (`now-24h`, `now/d`). Reading the audit log is itself recorded, so a default `NOT category: audit` pill hides those reads until it is removed.

## Rankings

**Credited chapter**: one `readingRewards` row: a chapter whose read earned page credit, which is time-gated, capped per day and given once per chapter number of a media. Rankings, the chapters-read metric and reader levels count credited chapters, never raw reading history.

**Reader totals**: the `readerTotals` table: per reader, their credited chapters, pages and when they reached that total, for each day, week, month and all time. Postgres triggers on `readingRewards` keep it in step with every insert, update and delete, so the readers ranking and closures read an index instead of aggregating credits. Daily totals are dropped a week after their day closes.

**Ranking period**: a calendar period in UTC: a day from midnight, a week from Monday 00:00, a month from the 1st 00:00. The live rankings show the current week, the current month or all time; the readers ranking also closes days, weeks and months.

**Closure**: the worker writing a `rankingPeriods` row for an ended readers period and its final top 10 in `rankingResults`, with the ranking rewards, ranking achievements and notifications, in one transaction keyed by the unique (kind, startsAt) row, so a period pays once. It closes every ended period after the last closed one of its kind, oldest first; the migration seeded one closed period per kind as the watermark, so nothing before the deployment is paid. Closures are immutable history.

**Ranking reward**: the points a closed week or month adds to the balance of its top 10 readers (`RANKING_REWARD_POINTS`). Days pay nothing: they only exist to find streaks.

## Achievements

**Achievement**: an entry of the catalog in `@taiyomoe/db/achievements`, with a category, a rarity, criteria and rewards (points, cosmetics). A user holds it once it has a `userAchievements` row; a repeatable one counts how many times it was earned. Cosmetics with an `achievement` unlock are unlocked by holding it.

**Metric achievement**: an achievement earned by reaching a threshold on a metric (credited chapters, published chapters uploaded, non-banned followers, live comments). It is awarded in the transaction that moves the metric, by `awardMetricAchievements`, which evaluates all of them for one user in one statement.

**Ranking achievement**: an achievement earned by a closure: a rank in a closed day, week or month of the readers ranking, or a streak.

**Streak**: consecutive closed days of the readers ranking finished #1 by the same user. A streak of 3, 7 or 30 earns its achievement once.
