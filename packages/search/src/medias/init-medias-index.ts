import type { MediaDocument } from "./get-media-document"
import { type DrainSearchOutboxDeps, drainSearchOutbox } from "./drain-search-outbox"

const filterableAttributes = [
  "type",
  "status",
  "source",
  "demography",
  "countryOfOrigin",
  "contentRating",
  "flag",
  "createdAt",
  "updatedAt",
  "startDate",
  "endDate",
  "tagKeys",
  "spoilerTagKeys",
  "linkProviders",
  "linkValues",
  "titleLanguages",
  "chapterLanguages",
  "coverLanguages",
  "authorIds",
  "artistIds",
  "libraryCount",
  "chapterCount",
  "ratingCount",
] satisfies Array<keyof MediaDocument>
const searchableAttributes = ["mainTitle.title", "titles", "synopsis", "staffNames"]
const sortableAttributes = [
  "createdAt",
  "updatedAt",
  "startDate",
  "endDate",
  "_sortMainTitle",
  "libraryCount",
  "chapterCount",
  "ratingScore",
] satisfies Array<keyof MediaDocument>
const displayedAttributes = [
  "id",
  "type",
  "status",
  "source",
  "demography",
  "countryOfOrigin",
  "contentRating",
  "flag",
  "createdAt",
  "updatedAt",
  "startDate",
  "endDate",
  "tagKeys",
  "spoilerTagKeys",
  "linkProviders",
  "titleLanguages",
  "chapterLanguages",
  "coverLanguages",
  "titles",
  "synopsis",
  "staffNames",
  "authorIds",
  "artistIds",
  "mainTitle",
  "mainCoverId",
  "libraryCount",
  "chapterCount",
  "ratingCount",
  "ratingAverage",
] satisfies Array<keyof MediaDocument>

export const initMediasIndex = async (deps: DrainSearchOutboxDeps) => {
  const { db, meili, mediasIndex } = deps
  const created = await meili.createIndex(mediasIndex, { primaryKey: "id" }).waitTask()

  if (created.status !== "succeeded" && created.error?.code !== "index_already_exists") {
    throw new Error(
      `Could not create Meilisearch index ${mediasIndex}: ${created.error?.message ?? created.status}`,
    )
  }

  await meili
    .index(mediasIndex)
    .updateSettings({
      searchableAttributes,
      filterableAttributes,
      sortableAttributes,
      displayedAttributes,
    })
    .waitTask()

  // Going through the outbox gives the rebuild the drain's guarantees: per-media locks, and rows
  // removed only once Meilisearch applied their push. A failed rebuild leaves its rows to the worker.
  const enqueued = await db
    .insertInto("searchOutbox")
    .columns(["mediaId"])
    .expression(db.selectFrom("medias").select("id").where("deletedAt", "is", null))
    .executeTakeFirst()

  // oxlint-disable-next-line no-console
  console.log(`Reindexing ${enqueued.numInsertedOrUpdatedRows} medias...`)

  const { synced, removed } = await drainSearchOutbox(deps, { limit: Number.POSITIVE_INFINITY })

  // oxlint-disable-next-line no-console
  console.log(`  pushed ${synced}, removed ${removed}`)
}
