import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "vitest"
import plugin from "../plugin"

// oxlint-disable-next-line typescript/strict-void-return
RuleTester.describe = describe
RuleTester.it = it

new RuleTester().run("no-instanceof-api-error", plugin.rules["no-instanceof-api-error"], {
  valid: [
    'const code = getApiErrorCode(error) ?? "UNKNOWN"',
    "const isType = error instanceof TypeError",
  ],
  invalid: [
    {
      code: "if (error instanceof ApiError) { show(error.code) }",
      errors: [{ messageId: "instanceof" }],
    },
  ],
})
