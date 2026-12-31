import { chapterUploadJob } from "@taiyomoe/queue"
import { randomUUID } from "node:crypto"
import { describe, expect } from "vitest"
import { test } from "../setup"

describe("chapterUploadJob", () => {
  test("queues an upload under its task id", async () => {
    await expect(chapterUploadJob.enqueue({ taskId: randomUUID() })).resolves.toBeUndefined()
  })
})
