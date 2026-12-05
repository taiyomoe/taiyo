import { userAudit } from "@taiyomoe/audit"
import { sql, userSettingsSchema } from "@taiyomoe/db"
import { Hono } from "hono"
import { describeRoute, resolver } from "hono-openapi"
import { mapValues } from "remeda"
import z from "zod"
import { audited } from "../middlewares/audited-middleware"
import { validateJson } from "../middlewares/validate-json-middleware"
import { withAuth } from "../middlewares/with-auth-middleware"
import { withTransaction } from "../middlewares/with-transaction-middleware"
import { updateUser } from "../user-account"
import { auditChanges } from "../utils/audit"
import { getOpenApiResponses } from "../utils/openapi-helper"
import { apiSuccessEnvelope } from "../utils/schemas"

type WithoutDefaults<Shape> = {
  [Key in keyof Shape]: Shape[Key] extends z.ZodCatch<z.ZodDefault<infer Setting>>
    ? z.ZodOptional<Setting>
    : never
}

// Reading saved settings turns an invalid value into its default; saving one refuses it instead.
const withoutDefaults = <Shape extends Record<string, z.ZodCatch<z.ZodDefault>>>(shape: Shape) =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  mapValues(shape, (setting) =>
    z.optional(setting.unwrap().unwrap()),
  ) as unknown as WithoutDefaults<Shape>
const settingsSchema = z.object(withoutDefaults(userSettingsSchema.shape))
const bodySchema = settingsSchema.omit({ preferredTitles: true, homeLayout: true })

export const updateMySettingsHandler = new Hono().patch(
  "/me/settings",
  describeRoute({
    summary: "Update my settings",
    description:
      "Updates the given settings and leaves the others unchanged. Returns every setting you have saved: a setting you never saved is omitted and takes its default value.\n\n**Authentication:** signed-in user.",
    tags: ["Settings"],
    responses: {
      200: {
        description: "Settings updated.",
        content: {
          "application/json": { schema: resolver(apiSuccessEnvelope(settingsSchema)) },
        },
      },
      ...getOpenApiResponses({
        401: true,
        403: true,
        422: "The request body failed validation.",
      }),
    },
  }),
  audited(userAudit.SETTINGS_UPDATE, (c) => ({ id: c.var.user?.id })),
  withAuth(),
  validateJson(bodySchema),
  withTransaction,
  async (c) => {
    const { user } = c.var

    c.var.audit.set({ changes: auditChanges(user.settings, c.var.json) })

    const { settings } = await updateUser(c.var, user.id)
      .set({
        settings: sql`${sql.ref("settings")} || ${JSON.stringify(c.var.json)}::jsonb`,
      })
      .returning("settings")
      .executeTakeFirstOrThrow()

    return c.ok(settings)
  },
)
