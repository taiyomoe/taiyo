import { type Job, type JobsOptions, Queue, Worker } from "bullmq"
import { audit, type AuditActor, type AuditInput, type AuditTarget, log } from "evlog"
import { createBullConnection } from "./connection"

export type JobContext = {
  /** Whether BullMQ gives up on the job if this attempt fails. */
  isFinalAttempt: boolean
}

type JobQueue = {
  name: string
  concurrency: number
  /** The queue, opened on first use. */
  get: () => Queue
  close: () => Promise<void>
}

type AuditAction = (
  input: Omit<AuditInput, "action" | "target"> & { target?: Omit<AuditTarget, "type"> },
) => AuditInput

export type JobDefinition<Deps, Data> = {
  queue: JobQueue
  /** The BullMQ job name, which routes a job to its run. */
  name: string
  /** Repeats the job on this schedule. */
  schedule?: { pattern: string } | { every: number }
  /** The resource a job is about: it is queued once per id, and is the target of its audit. */
  id?: (data: Data) => string
  run: (deps: Deps, data: Data, ctx: JobContext) => Promise<unknown>
  /**
   * Audits every run about `id`, which it needs: a failure with its reason, and a success with
   * what the run resolved, unless it resolved nothing. A resolved FAILED status is a failure.
   */
  audit?: { actor: AuditActor; action: AuditAction }
}

const logConnectionErrors = (
  name: string,
  emitter: { on: (event: "error", listener: (err: Error) => void) => unknown },
) => {
  emitter.on("error", (err) => {
    log.error("bullmq", `${name}: ${err.message}`)
  })
}

/** A queue whose worker runs `concurrency` jobs at once, and adds every job with `options`. */
export const defineQueue = (
  name: string,
  { concurrency = 1, options }: { concurrency?: number; options?: JobsOptions } = {},
): JobQueue => {
  let queue: Queue | undefined

  return {
    name,
    concurrency,
    get: () => {
      if (queue === undefined) {
        queue = new Queue(name, {
          connection: createBullConnection(),
          ...(options === undefined ? {} : { defaultJobOptions: options }),
        })
        logConnectionErrors(name, queue)
      }

      return queue
    },
    close: async () => {
      await queue?.close()
    },
  }
}

export const defineJob = <Deps, Data = undefined>(job: JobDefinition<Deps, Data>) => ({
  ...job,
  enqueue: async (data: Data) => {
    await job.queue.get().add(job.name, data, job.id === undefined ? {} : { jobId: job.id(data) })
  },
})

export type Producer<Data> = { enqueue: (data: Data) => Promise<void> }

type ReceivedJob = Pick<Job, "name" | "data" | "attemptsMade" | "opts">

const runJob = async <Deps, Data>(
  definition: JobDefinition<Deps, Data>,
  deps: Deps,
  data: Data,
  { attemptsMade, opts }: ReceivedJob,
) => {
  const ctx = { isFinalAttempt: attemptsMade + 1 >= (opts.attempts ?? 1) }

  if (definition.audit === undefined || definition.id === undefined) {
    await definition.run(deps, data, ctx)

    return
  }

  const { actor, action } = definition.audit
  const id = definition.id(data)

  try {
    const result = await definition.run(deps, data, ctx)

    if (typeof result === "object" && result !== null) {
      audit(
        action({
          actor,
          target: { id, ...result },
          outcome: "status" in result && result.status === "FAILED" ? "failure" : "success",
        }),
      )
    }
  } catch (err) {
    audit(
      action({
        actor,
        target: { id },
        outcome: "failure",
        reason: err instanceof Error ? err.message : String(err),
      }),
    )

    throw err
  }
}

/** @internal Exported for its tests. */
export class UnknownJobError extends Error {}

/** @internal Exported for its tests. */
export const createProcessor = <Deps>(
  queue: JobQueue,
  jobs: ReadonlyArray<JobDefinition<Deps, never>>,
  deps: Deps,
) => {
  const byName = new Map<string, (job: ReceivedJob) => Promise<void>>()

  for (const definition of jobs) {
    if (byName.has(definition.name)) {
      throw new Error(`${queue.name} declares job "${definition.name}" twice`)
    }

    byName.set(definition.name, (job) =>
      // BullMQ types job data as any: it is what this job was enqueued or scheduled with.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      runJob(definition, deps, job.data as never, job),
    )
  }

  return async (job: ReceivedJob) => {
    const run = byName.get(job.name)

    if (run === undefined) {
      throw new UnknownJobError(`${queue.name} has no handler for job "${job.name}"`)
    }

    await run(job)
  }
}

/**
 * Starts one worker per queue of `jobs`, and schedules the jobs that repeat. Resolves a function
 * that closes the workers and the queues.
 */
export const startJobs = async <Deps>(
  jobs: ReadonlyArray<JobDefinition<Deps, never>>,
  deps: Deps,
) => {
  const queues = [...new Set(jobs.map(({ queue }) => queue))]
  const workers = queues.map((queue) => {
    const worker = new Worker(
      queue.name,
      createProcessor(
        queue,
        jobs.filter((job) => job.queue === queue),
        deps,
      ),
      { connection: createBullConnection(), concurrency: queue.concurrency },
    )

    logConnectionErrors(queue.name, worker)

    return worker
  })

  for (const { queue, name, schedule } of jobs) {
    if (schedule !== undefined) {
      await queue
        .get()
        .upsertJobScheduler(name, schedule, { name })
        .catch((err: unknown) => {
          log.warn(
            "bullmq",
            `${queue.name}/${name} schedule not applied (store may not support it): ${err instanceof Error ? err.message : String(err)}`,
          )
        })
    }
  }

  return async () => {
    await Promise.all([
      ...workers.map((worker) => worker.close()),
      ...queues.map((queue) => queue.close()),
    ])
  }
}
