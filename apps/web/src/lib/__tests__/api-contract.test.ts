import type { InferRequestType, InferResponseType } from "hono/client"
import { describe, expectTypeOf, it } from "vitest"
import type { api } from "../api"

// These assertions run in the type checker (`pnpm lint`), not at runtime. They fail if apps/api
// stops returning `Response & TypedResponse<JSONParsed<T>, …>` from `c.ok`/`c.fail`, or if a
// validator drops its `Input` generic: either change turns this client into `any` silently.
type LatestChapters = InferResponseType<typeof api.chapters.latest.$get, 200>
type SearchBody = InferRequestType<typeof api.medias.search.$post>["json"]

describe("the Hono RPC client", () => {
  it("types the responses of apps/api", () => {
    expectTypeOf<LatestChapters>().not.toBeAny()
    expectTypeOf<LatestChapters["success"]>().toEqualTypeOf<true>()
    expectTypeOf<LatestChapters["data"]>().not.toBeAny()
  })

  it("types a Date column as the string the JSON carries", () => {
    expectTypeOf<LatestChapters["data"][number]["createdAt"]>().toEqualTypeOf<string>()
  })

  it("types JSON request bodies", () => {
    expectTypeOf<SearchBody>().not.toBeAny()
    expectTypeOf<SearchBody>().toHaveProperty("q")
  })
})
