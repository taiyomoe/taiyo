import { randomUUID } from "node:crypto"
import { describe, expect } from "vitest"
import type { Services } from "../../services"
import { signInAs } from "../helpers/auth"
import { api } from "../helpers/request"
import { test } from "../setup"

const anyString: unknown = expect.any(String)
const seedGroup = async (services: Services, creatorId: string) => {
  const id = randomUUID()

  await services.db
    .insertInto("groups")
    .values({ id, name: `Group ${id}`, creatorId })
    .execute()

  return id
}

describe("GET /ownership-requests/mine", () => {
  test("lists the caller's own requests only", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)
    const { userId: otherId } = await signInAs(services)
    const groupId = await seedGroup(services, userId)
    const otherGroupId = await seedGroup(services, otherId)

    await services.db
      .insertInto("groupOwnershipRequests")
      .values([
        { userId, groupId, message: "mine" },
        { userId: otherId, groupId: otherGroupId, message: "someone else's" },
      ])
      .execute()

    const res = await api<Array<{ message: string | null }>>(app, `/ownership-requests/mine`, {
      headers,
    })

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]?.message).toBe("mine")
  })

  test("returns the request's fields and its group, without its reviewer", async ({
    app,
    services,
  }) => {
    const { userId: adminId } = await signInAs(services, { role: "ADMIN" })
    const { headers, userId } = await signInAs(services)
    const groupId = await seedGroup(services, adminId)
    const { id } = await services.db
      .insertInto("groupOwnershipRequests")
      .values({
        userId,
        groupId,
        status: "REJECTED",
        message: "It's mine.",
        proofLinks: ["https://example.com/proof"],
        reviewerId: adminId,
        reviewerNote: "No proof of ownership.",
      })
      .returning("id")
      .executeTakeFirstOrThrow()
    const res = await api(app, "/ownership-requests/mine", { headers })

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data).toStrictEqual([
      {
        id,
        status: "REJECTED",
        message: "It's mine.",
        proofLinks: ["https://example.com/proof"],
        reviewerNote: "No proof of ownership.",
        createdAt: anyString,
        updatedAt: anyString,
        groupId,
        group: { id: groupId, name: `Group ${groupId}`, logoUrl: null },
      },
    ])
  })

  test("filters by status", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)
    const groupId = await seedGroup(services, userId)
    const otherGroupId = await seedGroup(services, userId)

    await services.db
      .insertInto("groupOwnershipRequests")
      .values([
        { userId, groupId, status: "PENDING", message: null },
        { userId, groupId: otherGroupId, status: "REJECTED", message: null },
      ])
      .execute()

    const res = await api<Array<{ status: string }>>(
      app,
      `/ownership-requests/mine?status=REJECTED`,
      {
        headers,
      },
    )

    expect(res.status).toBe(200)

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]?.status).toBe("REJECTED")
  })

  test("rejects unauthenticated requests with UNAUTHORIZED", async ({ app }) => {
    const res = await api(app, `/ownership-requests/mine`)

    expect(res.status).toBe(401)
  })

  test("returns VALIDATION_ERROR for an invalid status", async ({ app, services }) => {
    const { headers } = await signInAs(services)
    const res = await api(app, `/ownership-requests/mine?status=NOT_A_STATUS`, { headers })

    expect(res.status).toBe(422)
  })

  test("leaves out the requests on a deleted group", async ({ app, services }) => {
    const { headers, userId } = await signInAs(services)
    const groupId = await seedGroup(services, userId)
    const deletedGroupId = await seedGroup(services, userId)

    await services.db
      .insertInto("groupOwnershipRequests")
      .values([
        { userId, groupId, message: "kept" },
        { userId, groupId: deletedGroupId, message: "on a deleted group" },
      ])
      .execute()
    await services.db
      .updateTable("groups")
      .set({ deletedAt: new Date() })
      .where("id", "=", deletedGroupId)
      .execute()

    const res = await api<Array<{ message: string | null }>>(app, "/ownership-requests/mine", {
      headers,
    })

    if (!res.body.success) {
      throw new Error(`Expected success: ${JSON.stringify(res.body)}`)
    }

    expect(res.body.data.map((request) => request.message)).toEqual(["kept"])
  })
})
