import { S3Client } from "@aws-sdk/client-s3"
import { log } from "evlog"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.hoisted(() => {
  process.env.S3_PUBLIC_URL = "https://images.example.com/bucket/"
})

const { createStorage } = await import("../storage")
// Answers every DeleteObjects call without a network: `fail` decides each batch's outcome.
const createDeleteClient = (fail: (keys: string[]) => "batch" | string[]) => {
  const client = new S3Client({
    region: "auto",
    endpoint: "http://127.0.0.1:1",
    credentials: { accessKeyId: "test", secretAccessKey: "test" },
  })
  const batches: string[][] = []

  client.middlewareStack.add(
    () => (args) => {
      const keys =
        "Delete" in args.input ? (args.input.Delete?.Objects ?? []).map(({ Key }) => Key ?? "") : []
      const outcome = fail(keys)

      batches.push(keys)

      if (outcome === "batch") {
        return Promise.reject(new Error("store unreachable"))
      }

      return Promise.resolve({
        output: {
          $metadata: {},
          Errors: outcome.map((Key) => ({ Key, Code: "AccessDenied", Message: "denied" })),
        },
        response: {},
      })
    },
    { step: "initialize" },
  )

  return { storage: createStorage(client, "bucket"), batches }
}
const keysOf = (count: number) => Array.from({ length: count }, (_, index) => `k${index}`)

describe("deleteKeys", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("deletes in batches of 1000", async () => {
    const { storage, batches } = createDeleteClient(() => [])

    expect(await storage.deleteKeys(keysOf(2500))).toEqual([])
    expect(batches.map((batch) => batch.length)).toEqual([1000, 1000, 500])
  })

  it("sends nothing for no keys", async () => {
    const { storage, batches } = createDeleteClient(() => [])

    await storage.deleteKeys([])

    expect(batches).toEqual([])
  })

  it("logs and returns a failed batch, then deletes the next ones", async () => {
    const error = vi.spyOn(log, "error").mockImplementation(() => {})
    const { storage, batches } = createDeleteClient((keys) => (keys[0] === "k0" ? "batch" : []))

    expect(await storage.deleteKeys(keysOf(1200))).toEqual(keysOf(1000))
    expect(batches).toHaveLength(2)
    expect(error).toHaveBeenCalledOnce()
  })

  it("logs and returns the keys the store refused", async () => {
    const error = vi.spyOn(log, "error").mockImplementation(() => {})
    const { storage } = createDeleteClient(() => ["k1"])

    expect(await storage.deleteKeys(keysOf(3))).toEqual(["k1"])
    expect(error).toHaveBeenCalledWith({
      action: "storage.delete",
      bucket: "bucket",
      failures: [{ key: "k1", error: "AccessDenied: denied" }],
    })
  })
})
