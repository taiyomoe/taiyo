import { defineAuditAction, mockAudit } from "evlog"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createProcessor, defineJob, defineQueue, type JobContext, UnknownJobError } from "../job"

const queue = defineQueue("test-queue")
const actor = { type: "system", id: "test-worker" } as const
const action = defineAuditAction("test.run", { target: "task" })
const jobOf = (name: string, { attemptsMade = 0, attempts = 3 } = {}) => ({
  name,
  data: { taskId: "task-1" },
  attemptsMade,
  opts: { attempts },
})

describe("createProcessor", () => {
  const captured = mockAudit()

  afterEach(() => {
    captured.events.length = 0
  })

  it("runs the job named after the BullMQ job and no other", async () => {
    const first = vi.fn<() => Promise<void>>(() => Promise.resolve())
    const second = vi.fn<() => Promise<void>>(() => Promise.resolve())
    const process = createProcessor(
      queue,
      [
        defineJob({ queue, name: "first", run: first }),
        defineJob({ queue, name: "second", run: second }),
      ],
      {},
    )

    await process(jobOf("second"))

    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it("rejects an unknown job name", async () => {
    const process = createProcessor(
      queue,
      [defineJob({ queue, name: "first", run: vi.fn<() => Promise<void>>() })],
      {},
    )

    await expect(process(jobOf("firs"))).rejects.toThrow(UnknownJobError)
    await expect(process(jobOf("constructor"))).rejects.toThrow(UnknownJobError)
  })

  it("refuses a queue that declares a job name twice", () => {
    const job = defineJob({ queue, name: "first", run: vi.fn<() => Promise<void>>() })

    expect(() => createProcessor(queue, [job, job], {})).toThrow("twice")
  })

  it("tells the run whether BullMQ retries it after a failure", async () => {
    const contexts: JobContext[] = []
    const process = createProcessor(
      queue,
      [
        defineJob({
          queue,
          name: "first",
          run: (_deps: object, _data: unknown, ctx: JobContext) => {
            contexts.push(ctx)

            return Promise.resolve()
          },
        }),
      ],
      {},
    )

    await process(jobOf("first", { attemptsMade: 0 }))
    await process(jobOf("first", { attemptsMade: 2 }))
    await process(jobOf("first", { attempts: 1 }))

    expect(contexts).toEqual([
      { isFinalAttempt: false },
      { isFinalAttempt: true },
      { isFinalAttempt: true },
    ])
  })

  it("audits a run about its resource, as a success or a failure", async () => {
    const run = vi
      .fn<() => Promise<object | undefined>>()
      .mockResolvedValueOnce({ pageCount: 3 })
      .mockResolvedValueOnce({ status: "FAILED" })
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("S3 is down"))
    const process = createProcessor(
      queue,
      [
        defineJob({
          queue,
          name: "first",
          id: ({ taskId }: { taskId: string }) => taskId,
          run,
          audit: { actor, action },
        }),
      ],
      {},
    )

    await process(jobOf("first"))
    await process(jobOf("first"))
    await process(jobOf("first"))
    await expect(process(jobOf("first"))).rejects.toThrow("S3 is down")

    expect(
      captured.events.map(({ target, outcome, reason }) => ({ target, outcome, reason })),
    ).toEqual([
      {
        target: { type: "task", id: "task-1", pageCount: 3 },
        outcome: "success",
        reason: undefined,
      },
      {
        target: { type: "task", id: "task-1", status: "FAILED" },
        outcome: "failure",
        reason: undefined,
      },
      { target: { type: "task", id: "task-1" }, outcome: "failure", reason: "S3 is down" },
    ])
  })
})
