import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "vitest"
import plugin from "../plugin"

// oxlint-disable-next-line typescript/strict-void-return
RuleTester.describe = describe
RuleTester.it = it

const options = [
  [
    {
      table: "notifications",
      methods: ["insertInto"],
      allow: ["src/utils/notifications/notify.ts"],
      message: "Use `notify`.",
    },
  ],
]

new RuleTester().run("gated-writes", plugin.rules["gated-writes"], {
  valid: [
    { code: 'await db.updateTable("notifications").set({ readAt })', options },
    { code: 'await db.insertInto("comments").values(row)', options },
    {
      code: 'await db.insertInto("notifications").values(rows)',
      filename: "apps/api/src/utils/notifications/notify.ts",
      options,
    },
    { code: 'await db.insertInto("notifications").values(rows)' },
  ],
  invalid: [
    {
      code: 'await db.insertInto("notifications").values({ userId, type })',
      filename: "apps/api/src/handlers/vote-review-handler.ts",
      options,
      errors: [{ messageId: "gated" }],
    },
  ],
})
