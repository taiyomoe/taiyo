import { userAudit } from "@taiyomoe/audit"
import { Hono } from "hono"
import { describeRoute, resolver } from "hono-openapi"
import z from "zod"
import { removeImage } from "../image-store"
import { audited } from "../middlewares/audited-middleware"
import { withAuth } from "../middlewares/with-auth-middleware"
import { withTransaction } from "../middlewares/with-transaction-middleware"
import { updateUser } from "../user-account"
import { getOpenApiResponses } from "../utils/openapi-helper"
import { apiSuccessEnvelope } from "../utils/schemas"
import { getOwnedAvatarKey } from "./update-my-avatar-handler"

export const deleteMyAvatarHandler = new Hono().delete(
  "/me/avatar",
  describeRoute({
    summary: "Remove my avatar",
    description:
      "Removes your avatar, so your initial shows instead. Removing an avatar you do not have does nothing.\n\n**Authentication:** signed-in user.",
    tags: ["Profile"],
    responses: {
      200: {
        description: "Avatar removed.",
        content: {
          "application/json": {
            schema: resolver(
              apiSuccessEnvelope(
                z.object({
                  image: z.null().meta({ description: "The URL of your avatar, now null." }),
                }),
              ),
            ),
          },
        },
      },
      ...getOpenApiResponses({ 401: true, 403: true }),
    },
  }),
  audited(userAudit.AVATAR_REMOVE, (c) => ({ id: c.var.user?.id })),
  withAuth(),
  withTransaction,
  async (c) => {
    const { user } = c.var
    const key = getOwnedAvatarKey(user.id, user.image ?? null)

    await updateUser(c.var, user.id).set({ image: null }).execute()

    if (key !== null) {
      removeImage(c.var, key)
    }

    return c.ok({ image: null })
  },
)
