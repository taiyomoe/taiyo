import type { Media, Selectable } from "@taiyomoe/db"
import { createMiddleware } from "hono/factory"
import z from "zod"
import { withRequestSpec } from "../utils/openapi-helper"

const paramSchema = z.object({
  id: z.uuid().meta({ description: "The ID of the media." }),
})

export const checkMedia = (
  opts: {
    includeDeleted?: boolean
    refuseLocked?: boolean
    /**
     * Keeps the media row key-share locked until the transaction ends, so a write to what hangs off
     * the media waits for a merge that is moving it, then sees the duplicate deleted.
     */
    lockForWrite?: boolean
  } = {},
) =>
  withRequestSpec(
    createMiddleware<{
      Variables: { media: Selectable<Media> }
    }>(async (c, next) => {
      const parsed = paramSchema.safeParse({ id: c.req.param("id") })

      if (!parsed.success) {
        return c.fail("VALIDATION_ERROR", parsed.error.issues)
      }

      const { id } = parsed.data
      const { db, log } = c.var

      log.set({ media: { id } })

      const base = db.selectFrom("medias").selectAll().where("id", "=", id)
      const query = opts.includeDeleted === true ? base : base.where("deletedAt", "is", null)
      const media = await (
        opts.lockForWrite === true ? query.forKeyShare() : query
      ).executeTakeFirst()

      if (!media) {
        return c.fail("MEDIA_NOT_FOUND")
      }

      if (opts.refuseLocked === true && media.flag === "LOCKED") {
        return c.fail("MEDIA_LOCKED", { mediaId: media.id })
      }

      log.set({ media })

      c.set("media", media)

      return next()
    }),
    "param",
    paramSchema,
  )
