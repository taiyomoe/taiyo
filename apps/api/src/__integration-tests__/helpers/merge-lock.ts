import { sql } from "@taiyomoe/db"
import type { Services } from "../../services"

const waitForLockWaiter = async ({ db }: Services) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const { rows } = await sql<{ count: number }>`
      SELECT count(*)::int AS count
      FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'
    `.execute(db)

    if ((rows[0]?.count ?? 0) > 0) {
      return
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 50)
    })
  }

  throw new Error("No query ever waited on the merge's lock")
}

/**
 * Locks the media as a merge does, then, once another query waits on that lock, deletes the media
 * and commits, like a merge finishing with it as the duplicate.
 */
export const mergeAwayWhileWaited = async (services: Services, mediaId: string) => {
  let finish = () => {}
  const finished = new Promise<void>((resolve) => {
    finish = resolve
  })
  let locked = () => {}
  const lockTaken = new Promise<void>((resolve) => {
    locked = resolve
  })
  const merge = services.db.transaction().execute(async (trx) => {
    await trx.selectFrom("medias").select("id").where("id", "=", mediaId).forUpdate().execute()
    locked()
    await finished
    await trx
      .updateTable("medias")
      .set({ deletedAt: new Date() })
      .where("id", "=", mediaId)
      .execute()
  })

  await lockTaken

  return async () => {
    await waitForLockWaiter(services)
    finish()
    await merge
  }
}
