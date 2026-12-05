import type { NotificationEvents } from "@taiyomoe/cache/notification-events"
import type z from "zod"
import { config } from "@taiyomoe/config"
import { type DB, type Kysely, type NotificationType, sql } from "@taiyomoe/db"
import type { moderationPayloadSchemas } from "./schemas"

type ModerationNotice = {
  [Type in keyof typeof moderationPayloadSchemas]: {
    type: Type
    userId: string
    payload: z.infer<(typeof moderationPayloadSchemas)[Type]>
  }
}[keyof typeof moderationPayloadSchemas]
type GatheredNotice =
  | { type: "FOLLOW"; userId: string }
  | { type: "COMMENT_LIKE"; userId: string; commentId: string }
type SingleNotice = { type: "COMMENT_REPLY"; userId: string; commentId: string } | ModerationNotice

/** A notification to write: what happened, and who hears of it. */
export type Notice = GatheredNotice | SingleNotice

/** What a route that notifies has once it is signed in and in a transaction. */
export type NotifyContext = {
  db: Kysely<DB>
  user: { id: string }
  afterCommit: (callback: () => Promise<void>) => void
  notificationEvents: NotificationEvents
}

/** The setting that turns each type off. Nobody can turn the other types off. */
const SETTINGS: Partial<
  Record<NotificationType, "notifyReplies" | "notifyLikes" | "notifyFollows">
> = { COMMENT_REPLY: "notifyReplies", COMMENT_LIKE: "notifyLikes", FOLLOW: "notifyFollows" }
const isGathered = (notice: Notice): notice is GatheredNotice =>
  notice.type === "FOLLOW" || notice.type === "COMMENT_LIKE"
const isEnabled = async (db: Kysely<DB>, notice: Notice) => {
  const setting = SETTINGS[notice.type]

  if (setting === undefined) {
    return true
  }

  const recipient = await db
    .selectFrom("users")
    .select(
      sql<boolean>`coalesce(("settings" ->> ${setting})::boolean, ${config.settings[setting]})`.as(
        "enabled",
      ),
    )
    .where("id", "=", notice.userId)
    .executeTakeFirst()

  return recipient?.enabled === true
}
/**
 * Adds `actorId` to the recipient's unread notification about the same target, or opens a new one
 * once the previous is read. Each person counts once per target, so following again or upvoting
 * again never notifies twice. Resolves whether the recipient's notifications changed.
 */
const gather = async (db: Kysely<DB>, notice: GatheredNotice, actorId: string) => {
  const { type, userId } = notice
  const commentId = notice.type === "COMMENT_LIKE" ? notice.commentId : null

  // Serialises concurrent events for the same target until the transaction ends.
  await sql`select pg_advisory_xact_lock(hashtextextended(${`notification:${type}:${userId}:${commentId ?? ""}`}, 0))`.execute(
    db,
  )

  const sameTarget = db
    .selectFrom("notifications as n")
    .where("n.userId", "=", userId)
    .where("n.type", "=", type)
    .where((eb) =>
      commentId === null ? eb("n.commentId", "is", null) : eb("n.commentId", "=", commentId),
    )
  const counted = await sameTarget
    .innerJoin("notificationActors as na", "na.notificationId", "n.id")
    .where("na.actorId", "=", actorId)
    .select("n.id")
    .executeTakeFirst()

  if (counted !== undefined) {
    return false
  }

  const open = await sameTarget
    .where("n.readAt", "is", null)
    .select("n.id")
    .orderBy("n.lastEventAt", "desc")
    .limit(1)
    .executeTakeFirst()
  const { id } =
    open === undefined
      ? await db
          .insertInto("notifications")
          .values({ userId, type, commentId })
          .returning("id")
          .executeTakeFirstOrThrow()
      : await db
          .updateTable("notifications")
          .set({ lastEventAt: sql<Date>`CURRENT_TIMESTAMP` })
          .where("id", "=", open.id)
          .returning("id")
          .executeTakeFirstOrThrow()

  await db.insertInto("notificationActors").values({ notificationId: id, actorId }).execute()

  return true
}

/**
 * Writes the notifications of what the signed-in user just did, and tells the recipients' inboxes
 * once the transaction commits. Nobody hears of their own actions, nor of a type they turned off.
 * Follows and upvotes are gathered per target; every other notice is a notification of its own.
 */
export const notify = async (context: NotifyContext, notices: readonly Notice[]) => {
  const { db, user, afterCommit, notificationEvents } = context

  if (!db.isTransaction) {
    throw new Error("notify must run in a transaction")
  }

  const notified = new Set<string>()
  const singles: SingleNotice[] = []

  for (const notice of notices) {
    if (notice.userId === user.id || !(await isEnabled(db, notice))) {
      continue
    }

    if (!isGathered(notice)) {
      singles.push(notice)
      notified.add(notice.userId)
    } else if (await gather(db, notice, user.id)) {
      notified.add(notice.userId)
    }
  }

  if (singles.length > 0) {
    await db.insertInto("notifications").values(singles).execute()
  }

  if (notified.size > 0) {
    afterCommit(() => notificationEvents.publish([...notified]))
  }
}
