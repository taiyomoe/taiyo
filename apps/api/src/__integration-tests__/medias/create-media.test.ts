import { GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3"
import { randomUUID } from "node:crypto"
import sharp from "sharp"
import { describe, expect } from "vitest"
import { defined } from "../helpers/assert"
import { signInAs } from "../helpers/auth"
import { invalidImage, tinyPng } from "../helpers/fixtures"
import { api } from "../helpers/request"
import { test } from "../setup"

const getForm = async (overrides?: Partial<{ skipTitle: boolean }>) => {
  const form = new FormData()

  if (overrides?.skipTitle !== true) {
    form.append("titles.0.title", `Test ${randomUUID()}`)
    form.append("titles.0.language", "en")
    form.append("titles.0.main", "true")
    form.append("titles.0.priority", "1")
  }

  form.append("covers.0.file", await tinyPng())
  form.append("covers.0.language", "en")
  form.append("covers.0.contentRating", "NORMAL")
  form.append("covers.0.main", "true")

  form.append("contentRating", "NORMAL")
  form.append("type", "MANGA")
  form.append("status", "RELEASING")
  form.append("source", "ORIGINAL")
  form.append("demography", "SHOUNEN")
  form.append("countryOfOrigin", "JAPAN")

  return form
}

describe("POST /medias", () => {
  test("creates a media with cover (DB + S3)", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm()
    const res = await api<{ id: string }>(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(201)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    const mediaId = res.body.data.id
    const media = await services.db
      .selectFrom("medias")
      .selectAll()
      .where("id", "=", mediaId)
      .executeTakeFirst()

    expect(media?.type).toBe("MANGA")

    const titles = await services.db
      .selectFrom("titles")
      .selectAll()
      .where("mediaId", "=", mediaId)
      .execute()

    expect(titles).toHaveLength(1)
    expect(titles[0]?.isMainTitle).toBe(true)

    const covers = await services.db
      .selectFrom("covers")
      .selectAll()
      .where("mediaId", "=", mediaId)
      .execute()

    expect(covers).toHaveLength(1)

    const s3Listing = await services.storage.client.send(
      new ListObjectsV2Command({
        Bucket: services.storage.bucket,
        Prefix: `medias/${mediaId}/covers/`,
      }),
    )

    expect(s3Listing.Contents).toHaveLength(1)
  }, 30_000)

  test("stores the trimmed synopsis and the release dates", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm()

    form.append("synopsis.en", " A hero who wins every fight in one punch.\n")
    form.append("synopsis.fr", " ")
    form.append("startDate", "2009-06-03T00:00:00.000Z")

    const res = await api<{ id: string }>(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(201)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    const media = await services.db
      .selectFrom("medias")
      .select(["synopsis", "startDate", "endDate"])
      .where("id", "=", res.body.data.id)
      .executeTakeFirstOrThrow()

    expect(media.synopsis).toEqual({ en: "A hero who wins every fight in one punch." })
    expect(media.startDate?.toISOString()).toBe("2009-06-03T00:00:00.000Z")
    expect(media.endDate).toBeNull()
  })

  test("keeps a numeric title verbatim", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm({ skipTitle: true })

    form.append("titles.0.title", "007")
    form.append("titles.0.language", "ja")
    form.append("titles.0.main", "true")

    const res = await api<{ id: string }>(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(201)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    const title = await services.db
      .selectFrom("titles")
      .select("title")
      .where("mediaId", "=", res.body.data.id)
      .executeTakeFirstOrThrow()

    expect(title.title).toBe("007")
  })

  test("parses the number and boolean fields sent as text", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm({ skipTitle: true })
    const anilistId = Math.floor(Math.random() * 1_000_000_000) + 1

    form.append("titles.0.title", "Test true")
    form.append("titles.0.language", "en")
    form.append("titles.0.main", "true")
    form.append("titles.0.priority", "2")
    form.append("titles.0.isAcronym", "true")
    form.append("covers.0.volume", "3")
    form.append("tags.0.key", "COWBOYS")
    form.append("tags.0.isSpoiler", "true")
    form.append("links.anilist", String(anilistId))

    const res = await api<{ id: string }>(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(201)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    const mediaId = res.body.data.id
    const media = await services.db
      .selectFrom("medias")
      .select(["tags", "links"])
      .where("id", "=", mediaId)
      .executeTakeFirstOrThrow()
    const title = await services.db
      .selectFrom("titles")
      .select(["title", "priority", "isAcronym"])
      .where("mediaId", "=", mediaId)
      .executeTakeFirstOrThrow()
    const cover = await services.db
      .selectFrom("covers")
      .select("volume")
      .where("mediaId", "=", mediaId)
      .executeTakeFirstOrThrow()

    expect(media.tags).toEqual([{ key: "COWBOYS", isSpoiler: true }])
    expect(media.links).toEqual({ anilist: anilistId })
    expect(title).toEqual({ title: "Test true", priority: 2, isAcronym: true })
    expect(Number(cover.volume)).toBe(3)
  })

  test("rejects unauthenticated requests with UNAUTHORIZED", async ({ app }) => {
    const form = await getForm()
    const res = await api(app, "/medias", { method: "POST", form })

    expect(res.status).toBe(401)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("UNAUTHORIZED")
  })

  test("rejects banned users with FORBIDDEN", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN", banned: true })
    const form = await getForm()
    const res = await api(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(403)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("FORBIDDEN")
  })

  test("rejects USER role with FORBIDDEN", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "USER" })
    const form = await getForm()
    const res = await api(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(403)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("FORBIDDEN")
  })

  test("returns VALIDATION_ERROR when titles are missing", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm({ skipTitle: true })
    const res = await api(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(422)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("VALIDATION_ERROR")
  })

  test("returns INVALID_IMAGE for a fake image file", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm()

    form.set("covers.0.file", invalidImage())

    const res = await api(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(422)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("INVALID_IMAGE")
  })

  test("strips EXIF metadata from uploaded covers", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm()
    const exif = await sharp({
      create: { width: 4, height: 4, channels: 3, background: { r: 30, g: 30, b: 200 } },
    })
      .withExif({ IFD0: { Copyright: "advisor-test", Make: "TestCam", Model: "TestModel" } })
      .jpeg()
      .toBuffer()

    form.set(
      "covers.0.file",
      new File([new Uint8Array(exif)], "with-exif.jpg", { type: "image/jpeg" }),
    )

    const res = await api<{ id: string }>(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(201)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    const mediaId = res.body.data.id
    const s3Listing = await services.storage.client.send(
      new ListObjectsV2Command({
        Bucket: services.storage.bucket,
        Prefix: `medias/${mediaId}/covers/`,
      }),
    )
    const key = s3Listing.Contents?.[0]?.Key

    if (key === undefined || key === "") {
      throw new Error("Expected one cover object in S3")
    }

    const object = await services.storage.client.send(
      new GetObjectCommand({ Bucket: services.storage.bucket, Key: key }),
    )
    const bytes = Buffer.from(await defined(object.Body).transformToByteArray())
    const metadata = await sharp(bytes).metadata()

    expect(metadata.format).toBe("jpeg")
    expect(metadata.exif).toBeUndefined()
  })

  test("rejects a link another media has with MEDIA_LINK_CONFLICT", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const first = await getForm()

    first.append("links.anilist", "105953")

    const created = await api<{ id: string }>(app, "/medias", {
      method: "POST",
      headers,
      form: first,
    })

    if (!created.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(created.body)}`)
    }

    const second = await getForm()

    second.append("links.anilist", "105953")
    second.append("links.kitsu", "https://kitsu.app/manga/one-punch-man")

    const res = await api(app, "/medias", { method: "POST", headers, form: second })

    expect(res.status).toBe(409)
    expect(res.body).toMatchObject({
      code: "MEDIA_LINK_CONFLICT",
      details: {
        conflictingMediaId: created.body.data.id,
        providedLinks: { anilist: 105953, kitsu: "https://kitsu.app/manga/one-punch-man" },
      },
    })
  })

  test("rolls back DB + S3 when staff is missing", async ({ app, services }) => {
    const { headers } = await signInAs(services, { role: "ADMIN" })
    const form = await getForm()
    const staffId = randomUUID()

    form.append("staffs.0.staffId", staffId)
    form.append("staffs.0.role", "AUTHOR")

    const countBefore = await services.db.selectFrom("medias").select("id").execute()
    const res = await api(app, "/medias", { method: "POST", headers, form })

    expect(res.status).toBe(404)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body).toMatchObject({
      code: "STAFF_NOT_FOUND",
      details: { missingStaffIds: [staffId] },
    })

    const countAfter = await services.db.selectFrom("medias").select("id").execute()

    expect(countAfter).toHaveLength(countBefore.length)

    const s3Listing = await services.storage.client.send(
      new ListObjectsV2Command({ Bucket: services.storage.bucket, Prefix: "medias/" }),
    )

    expect(s3Listing.Contents ?? []).toHaveLength(0)
  })
})
