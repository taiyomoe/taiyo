import type { DB } from "@taiyomoe/db"
import type { Storage } from "@taiyomoe/s3"
import { config } from "@taiyomoe/config"
import { sql, type Kysely } from "kysely"

export type CommentImageReaperDeps = { db: Kysely<DB>; storage: Storage }

export const reapOrphanCommentImages = async (
  { db, storage }: CommentImageReaperDeps,
  now = new Date(),
) => {
  const cutoff = new Date(now.getTime() - config.comments.orphanImageHours * 60 * 60 * 1000)
  const orphans = await db
    .deleteFrom("commentImages as ci")
    .where(
      sql<boolean>`"ci"."createdAt" < (${cutoff.toISOString()}::timestamptz at time zone 'UTC')`,
    )
    .where((eb) =>
      eb.not(
        eb.or([
          eb.exists(
            eb
              .selectFrom("commentImageUsages as cu")
              .select("cu.imageId")
              .whereRef("cu.imageId", "=", "ci.id"),
          ),
          eb.exists(
            eb
              .selectFrom("commentImageFavorites as f")
              .select("f.imageId")
              .whereRef("f.imageId", "=", "ci.id"),
          ),
          eb.exists(
            eb
              .selectFrom("blockedCommentImages as b")
              .select("b.imageId")
              .whereRef("b.imageId", "=", "ci.id"),
          ),
        ]),
      ),
    )
    .returning(["ci.id", "ci.key", "ci.uploaderId", "ci.removedAt"])
    .execute()

  await storage.deleteKeys(
    orphans.filter((image) => image.removedAt === null).map((image) => image.key),
  )

  return orphans.map(({ id, uploaderId }) => ({ id, uploaderId }))
}
