import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "vitest"
import plugin from "../plugin"

// oxlint-disable-next-line typescript/strict-void-return
RuleTester.describe = describe
RuleTester.it = it

new RuleTester().run("no-raw-json-response", plugin.rules["no-raw-json-response"], {
  valid: [
    'new Hono().get("/", async (c) => c.ok({ id }))',
    'new Hono().get("/", async (c) => c.fail("NOT_FOUND"))',
    "const body = await res.json()",
  ],
  invalid: [
    {
      code: 'new Hono().get("/", async (c) => c.json({ id }))',
      errors: [{ messageId: "rawJson" }],
    },
  ],
})
