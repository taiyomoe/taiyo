import { randomUUID } from "node:crypto"
import { describe, expect } from "vitest"
import { signInAs } from "../helpers/auth"
import { api } from "../helpers/request"
import { seedGroup, seedMembership } from "../helpers/seed"
import { test } from "../setup"

type GroupItem = {
  id: string
  name: string
  logoUrl: string | null
}

describe("GET /groups", () => {
  test("returns a paginated list of groups", async ({ app }) => {
    const res = await api<GroupItem[]>(app, `/groups?perPage=100`)

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data.length).toBeGreaterThan(0)
    expect(res.body.data.some((g) => g.name === "scansPROJECT")).toBe(true)
  })

  test("exposes the logo as a URL, never as a key", async ({ app, services }) => {
    const user = await signInAs(services)
    const name = `Logo ${randomUUID()}`
    const groupId = await seedGroup(services, user.userId, name)
    const key = `groups/${groupId}/logos/${randomUUID()}.jpg`

    await seedMembership(services, { groupId, userId: user.userId, role: "OWNER" })
    await services.db.updateTable("groups").set({ logo: key }).where("id", "=", groupId).execute()

    const listed = await api<GroupItem[]>(app, `/groups?search=${encodeURIComponent(name)}`)
    const mine = await api<Array<{ group: GroupItem }>>(app, "/users/me/groups", {
      headers: user.headers,
    })

    if (!listed.body.success || !mine.body.success) {
      throw new Error(`Expected success: ${JSON.stringify([listed.body, mine.body])}`)
    }

    for (const group of [listed.body.data[0], mine.body.data[0]?.group]) {
      expect(group).not.toHaveProperty("logo")
      expect(group?.logoUrl).toMatch(new RegExp(`^https?://.+/${key}$`))
    }
  })

  test("returns VALIDATION_ERROR for an out-of-range perPage", async ({ app }) => {
    const res = await api(app, `/groups?perPage=999`)

    expect(res.status).toBe(422)
  })
})
