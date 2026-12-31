import type { Hono } from "hono"
import { randomUUID } from "node:crypto"
import { describe, expect } from "vitest"
import { signInAs } from "../helpers/auth"
import { api } from "../helpers/request"
import { test } from "../setup"

const LIMIT = 60
const newIp = () => `203.0.113.${randomUUID()}`
const search = (app: Hono, headers: Record<string, string>) =>
  api(app, "/medias/search", { method: "POST", headers, json: {} })
const exhaust = async (app: Hono, headers: Record<string, string>) => {
  const statuses: number[] = []

  for (let i = 0; i < LIMIT; i++) {
    statuses.push((await search(app, headers)).status)
  }

  expect(statuses.every((status) => status === 201)).toBe(true)
}

test.override({ search: true })

describe("POST /medias/search rate limit", () => {
  test("returns 429 after the per-IP budget is exhausted", async ({ app }) => {
    const headers = { "cf-connecting-ip": newIp() }

    await exhaust(app, headers)

    const blocked = await search(app, headers)

    expect(blocked.status).toBe(429)

    if (blocked.body.success) {
      throw new Error("Expected failure")
    }

    expect(blocked.body.code).toBe("RATE_LIMITED")
  }, 30_000)

  test("keys a signed-in searcher by their account, not their IP", async ({ app, services }) => {
    const ip = newIp()
    const { headers: cookie } = await signInAs(services)

    await exhaust(app, { ...cookie, "cf-connecting-ip": ip })

    expect((await search(app, { ...cookie, "cf-connecting-ip": newIp() })).status).toBe(429)

    const { headers: otherCookie } = await signInAs(services)

    expect((await search(app, { ...otherCookie, "cf-connecting-ip": ip })).status).toBe(201)
    expect((await search(app, { "cf-connecting-ip": ip })).status).toBe(201)
  }, 30_000)

  test("does not limit admins", async ({ app, services }) => {
    const { headers: cookie } = await signInAs(services, { role: "ADMIN" })
    const headers = { ...cookie, "cf-connecting-ip": newIp() }

    await exhaust(app, headers)

    expect((await search(app, headers)).status).toBe(201)
  }, 30_000)
})
