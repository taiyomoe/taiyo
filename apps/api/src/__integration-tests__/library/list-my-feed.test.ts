import { CONTENT_RATINGS } from "@taiyomoe/db"
import { describe, expect } from "vitest"
import { defined } from "../helpers/assert"
import { signInAs } from "../helpers/auth"
import { api } from "../helpers/request"
import { test } from "../setup"

const IN_LIBRARY_MEDIA_ID = "4e26b80f-6661-4f5f-93b4-6dfed052bbed"
const OUT_OF_LIBRARY_MEDIA_ID = "7a99da64-56e7-4bf6-8159-8db0d3b4f231"
const IN_LIBRARY_CHAPTER_ID = "13548c83-8d1a-4163-8830-c8f16fcd2eb7"

type FeedRow = {
  id: string
  number: number
  language: string
  createdAt: string
  mediaId: string
  mediaTitle: string | null
  isExternal: boolean
}

describe("GET /users/me/feed", () => {
  test("returns the chapters of the medias in the library", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()

    const liveChapters = await services.db
      .selectFrom("chapters")
      .select("id")
      .where("mediaId", "=", IN_LIBRARY_MEDIA_ID)
      .where("deletedAt", "is", null)
      .execute()
    const res = await api<FeedRow[]>(
      app,
      `/users/me/feed?perPage=100&contentRating=${CONTENT_RATINGS.join(",")}`,
      { headers },
    )

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.meta).toMatchObject({ page: 1, perPage: 100, total: liveChapters.length })
    expect(res.body.data.every((row) => row.mediaId === IN_LIBRARY_MEDIA_ID)).toBe(true)
    expect(res.body.data.some((row) => row.id === IN_LIBRARY_CHAPTER_ID)).toBe(true)

    for (const row of res.body.data) {
      expect(row.mediaTitle).toEqual(expect.any(String))
      expect(typeof row.isExternal).toBe("boolean")
      expect(row).toHaveProperty("externalUrl")
      expect(row).not.toHaveProperty("pages")
    }
  })

  test("excludes medias absent from the library", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()

    const res = await api<FeedRow[]>(app, `/users/me/feed?perPage=100`, { headers })

    if (!res.body.success) {
      throw new Error("Expected success")
    }

    expect(res.body.data.some((row) => row.mediaId === OUT_OF_LIBRARY_MEDIA_ID)).toBe(false)
  })

  test("orders by release date descending, breaking ties on id", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values([
        { userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" },
        { userId, mediaId: OUT_OF_LIBRARY_MEDIA_ID, status: "COMPLETED" },
      ])
      .execute()

    const res = await api<FeedRow[]>(app, `/users/me/feed?perPage=100`, { headers })

    if (!res.body.success) {
      throw new Error("Expected success")
    }

    expect(
      res.body.data.every((row, index, rows) => {
        if (index === 0) {
          return true
        }

        const previous = defined(rows[index - 1])

        return previous.createdAt === row.createdAt
          ? previous.id > row.id
          : previous.createdAt > row.createdAt
      }),
    ).toBe(true)
  })

  test("excludes deleted chapters", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()

    await services.db
      .updateTable("chapters")
      .set({ deletedAt: new Date() })
      .where("id", "=", IN_LIBRARY_CHAPTER_ID)
      .execute()

    const res = await api<FeedRow[]>(app, `/users/me/feed?perPage=100`, { headers })

    if (!res.body.success) {
      throw new Error("Expected success")
    }

    expect(res.body.data.some((row) => row.id === IN_LIBRARY_CHAPTER_ID)).toBe(false)
  })

  test("excludes chapters of deleted medias", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()

    await services.db
      .updateTable("medias")
      .set({ deletedAt: new Date() })
      .where("id", "=", IN_LIBRARY_MEDIA_ID)
      .execute()

    const res = await api<FeedRow[]>(app, `/users/me/feed?perPage=100`, { headers })

    if (!res.body.success) {
      throw new Error("Expected success")
    }

    expect(res.body.data).toHaveLength(0)
  })

  test("defaults to normal and suggestive chapters", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()
    await services.db
      .updateTable("medias")
      .set({ contentRating: "NSFW" })
      .where("id", "=", IN_LIBRARY_MEDIA_ID)
      .execute()

    const defaults = await api<FeedRow[]>(app, `/users/me/feed?perPage=100`, { headers })
    const nsfw = await api<FeedRow[]>(app, `/users/me/feed?perPage=100&contentRating=NSFW`, {
      headers,
    })

    if (!defaults.body.success || !nsfw.body.success) {
      throw new Error("Expected success")
    }

    expect(defaults.body.meta).toMatchObject({ total: 0 })
    expect(nsfw.body.data.some((row) => row.id === IN_LIBRARY_CHAPTER_ID)).toBe(true)
  })

  test("rates a chapter as the stricter of itself and its media", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)

    await services.db
      .insertInto("userLibraryEntries")
      .values({ userId, mediaId: IN_LIBRARY_MEDIA_ID, status: "READING" })
      .execute()
    await services.db
      .updateTable("medias")
      .set({ contentRating: "NORMAL" })
      .where("id", "=", IN_LIBRARY_MEDIA_ID)
      .execute()
    await services.db
      .updateTable("chapters")
      .set({ contentRating: "NORMAL" })
      .where("mediaId", "=", IN_LIBRARY_MEDIA_ID)
      .execute()
    await services.db
      .updateTable("chapters")
      .set({ contentRating: "NSFW" })
      .where("id", "=", IN_LIBRARY_CHAPTER_ID)
      .execute()

    const normal = await api<FeedRow[]>(app, `/users/me/feed?perPage=100&contentRating=NORMAL`, {
      headers,
    })
    const both = await api<FeedRow[]>(app, `/users/me/feed?perPage=100&contentRating=NORMAL,NSFW`, {
      headers,
    })

    if (!normal.body.success || !both.body.success) {
      throw new Error("Expected success")
    }

    expect(normal.body.data.some((row) => row.id === IN_LIBRARY_CHAPTER_ID)).toBe(false)
    expect(normal.body.data.length).toBeGreaterThan(0)
    expect(both.body.data.some((row) => row.id === IN_LIBRARY_CHAPTER_ID)).toBe(true)
    expect(both.body.meta).toMatchObject({ total: Number(normal.body.meta?.total) + 1 })
  })

  test("returns an empty feed for a fresh user", async ({ app, services }) => {
    const { headers } = await signInAs(services)
    const res = await api<FeedRow[]>(app, `/users/me/feed`, { headers })

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error("Expected success")
    }

    expect(res.body.data).toHaveLength(0)
    expect(res.body.meta).toMatchObject({ total: 0 })
  })

  test("rejects unauthenticated requests with UNAUTHORIZED", async ({ app }) => {
    const res = await api(app, `/users/me/feed`)

    expect(res.status).toBe(401)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("UNAUTHORIZED")
  })

  test("rejects banned users with FORBIDDEN", async ({ app, services }) => {
    const { headers } = await signInAs(services, { banned: true })
    const res = await api(app, `/users/me/feed`, { headers })

    expect(res.status).toBe(403)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("FORBIDDEN")
  })

  test("returns VALIDATION_ERROR for an out-of-range perPage", async ({ app, services }) => {
    const { headers } = await signInAs(services)
    const res = await api(app, `/users/me/feed?perPage=500`, { headers })

    expect(res.status).toBe(422)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("VALIDATION_ERROR")
  })

  test("returns VALIDATION_ERROR for an unknown content rating", async ({ app, services }) => {
    const { headers } = await signInAs(services)
    const res = await api(app, `/users/me/feed?contentRating=NORMAL,SPICY`, { headers })

    expect(res.status).toBe(422)
  })
})
