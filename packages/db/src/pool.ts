import pg from "pg"

// Timestamp columns hold UTC without a zone: the session, the values sent and the values
// read all use UTC whatever the process zone.
const SESSION_OPTIONS = "-c TimeZone=UTC"
const types = new pg.TypeOverrides()

types.setTypeParser(
  pg.types.builtins.TIMESTAMP,
  (value: string) => new Date(`${value.replace(" ", "T")}Z`),
)

export const createPool = (connectionString: string) => {
  // pg only reads this flag from its global defaults.
  pg.defaults.parseInputDatesAsUTC = true

  const pool = new pg.Pool({ connectionString, options: SESSION_OPTIONS, types })

  pool.on("error", (err) => {
    // oxlint-disable-next-line no-console
    console.error("idle Postgres client error:", err.message)
  })

  return pool
}
