import { initMediasIndex } from "@taiyomoe/search"
import { describe, expect } from "vitest"
import type { Services } from "../../services"
import { waitForMediaDoc } from "../helpers/wait"
import { test } from "../setup"

const SEEDED_MEDIA_ID = "4e26b80f-6661-4f5f-93b4-6dfed052bbed"
const TIMEOUT = 30_000
const readOutbox = async ({ db }: Services) => {
  const rows = await db.selectFrom("searchOutbox").select("mediaId").execute()

  return rows.map((row) => row.mediaId)
}

test.override({ search: true })

describe("initMediasIndex", () => {
  test(
    "rebuilds an existing index from the current data and drains the outbox",
    async ({ services }) => {
      await services.db
        .updateTable("titles")
        .set({ title: "Rebuilt main title" })
        .where("mediaId", "=", SEEDED_MEDIA_ID)
        .where("isMainTitle", "=", true)
        .execute()

      await initMediasIndex(services)

      expect(await readOutbox(services)).toEqual([])

      await waitForMediaDoc(
        services,
        SEEDED_MEDIA_ID,
        (doc) => doc?.mainTitle?.title === "Rebuilt main title",
      )
    },
    TIMEOUT,
  )

  test(
    "removes the document of a media deleted before the rebuild",
    async ({ services }) => {
      await services.db
        .updateTable("medias")
        .set({ deletedAt: new Date() })
        .where("id", "=", SEEDED_MEDIA_ID)
        .execute()

      await initMediasIndex(services)

      expect(await readOutbox(services)).toEqual([])

      await waitForMediaDoc(services, SEEDED_MEDIA_ID, (doc) => doc === null)
    },
    TIMEOUT,
  )

  test(
    "keeps the rows when Meilisearch accepts the push and then fails it",
    async ({ services }) => {
      // An index keyed on a field media documents lack: Meilisearch enqueues the push, then fails it.
      const mediasIndex = `${services.mediasIndex}_wrong_key`

      await services.meili.createIndex(mediasIndex, { primaryKey: "missingKey" }).waitTask()

      try {
        await expect(initMediasIndex({ ...services, mediasIndex })).rejects.toThrow(/failed/)
        expect(await readOutbox(services)).toContain(SEEDED_MEDIA_ID)
      } finally {
        await services.meili.deleteIndex(mediasIndex).waitTask()
      }
    },
    TIMEOUT,
  )

  test("rejects when the index cannot be created", async ({ services }) => {
    await expect(
      initMediasIndex({ ...services, mediasIndex: "not a valid index uid!" }),
    ).rejects.toThrow(/not a valid index uid/)
  })
})
