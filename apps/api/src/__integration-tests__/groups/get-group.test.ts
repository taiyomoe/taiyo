import { randomUUID } from "node:crypto"
import { describe, expect } from "vitest"
import { signInAs } from "../helpers/auth"
import { api } from "../helpers/request"
import { seedGroup } from "../helpers/seed"
import { test } from "../setup"

const SEEDED_GROUP_ID = "4d8a22ba-d8a0-4a98-b4f3-1d630fbd7de1"

type GroupDetail = {
  id: string
  name: string
  bannerUrl: string | null
}

describe("GET /groups/:id", () => {
  test("returns the group detail", async ({ app }) => {
    const res = await api<GroupDetail>(app, `/groups/${SEEDED_GROUP_ID}`)

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data.id).toBe(SEEDED_GROUP_ID)
    expect(res.body.data.name).toBe("scansPROJECT")
  })

  test("exposes the banner as a URL, never as a key", async ({ app, services }) => {
    const user = await signInAs(services)
    const groupId = await seedGroup(services, user.userId, `Banner ${randomUUID()}`)
    const key = `groups/${groupId}/banners/${randomUUID()}.jpg`
    const before = await api<GroupDetail>(app, `/groups/${groupId}`)

    await services.db.updateTable("groups").set({ banner: key }).where("id", "=", groupId).execute()

    const after = await api<GroupDetail>(app, `/groups/${groupId}`)

    if (!before.body.success || !after.body.success) {
      throw new Error(`Expected success: ${JSON.stringify([before.body, after.body])}`)
    }

    expect(before.body.data.bannerUrl).toBeNull()
    expect(after.body.data).not.toHaveProperty("banner")
    expect(after.body.data.bannerUrl).toMatch(new RegExp(`^https?://.+/${key}$`))
  })

  test("returns GROUP_NOT_FOUND for an unknown id", async ({ app }) => {
    const res = await api(app, `/groups/00000000-0000-0000-0000-000000000000`)

    expect(res.status).toBe(404)

    if (res.body.success) {
      throw new Error("Expected failure")
    }

    expect(res.body.code).toBe("GROUP_NOT_FOUND")
  })

  test("returns VALIDATION_ERROR for an invalid uuid", async ({ app }) => {
    const res = await api(app, `/groups/not-a-uuid`)

    expect(res.status).toBe(422)
  })
})
