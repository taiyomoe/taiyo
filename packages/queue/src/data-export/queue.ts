import { defineQueue, type Producer } from "../job"

export type DataExportJobData = {
  exportId: string
  /** Where the email sends the user, or null when the API knows no web origin. */
  settingsUrl: string | null
}

export type DataExportProducer = Producer<DataExportJobData>

// One archive at a time bounds the memory and the database snapshot an export holds.
export const dataExportQueue = defineQueue("data-export", {
  concurrency: 1,
  options: {
    attempts: 3,
    backoff: { type: "exponential", delay: 30_000 },
    removeOnComplete: { age: 3_600, count: 1_000 },
    removeOnFail: { age: 24 * 3_600 },
  },
})

/** The job that builds an archive. The worker runs it: it also sends the email. */
export const DATA_EXPORT_BUILD_JOB = "build"

export const dataExportProducer: DataExportProducer = {
  enqueue: async (data) => {
    await dataExportQueue.get().add(DATA_EXPORT_BUILD_JOB, data, { jobId: data.exportId })
  },
}
