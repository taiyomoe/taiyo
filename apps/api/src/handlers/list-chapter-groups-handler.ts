import { getPublicImageUrl } from "@taiyomoe/s3"
import { Hono } from "hono"
import { describeRoute, resolver } from "hono-openapi"
import z from "zod"
import { authorizeChapterView } from "../middlewares/authorize-chapter-view-middleware"
import { checkChapter } from "../middlewares/check-chapter-middleware"
import { withOptionalAuth } from "../middlewares/with-auth-middleware"
import { getOpenApiResponses } from "../utils/openapi-helper"
import { apiSuccessEnvelope } from "../utils/schemas"

const chapterGroupItemSchema = z.object({
  groupId: z.uuid().meta({ description: "The ID of the group." }),
  name: z.string().meta({ description: "The name of the group.", example: "Sunray Scans" }),
  logoUrl: z.url().nullable().meta({ description: "The URL of the group's logo, if any." }),
})

export const listChapterGroupsHandler = new Hono().get(
  "/:id/groups",
  describeRoute({
    summary: "List the groups of a chapter",
    description:
      "Lists the groups credited on a chapter, alphabetically by name. A chapter that is not published yet follows the same visibility rules as when getting the chapter.\n\n**Authentication:** optional.",
    tags: ["Chapter groups"],
    responses: {
      200: {
        description: "The groups of the chapter.",
        content: {
          "application/json": {
            schema: resolver(apiSuccessEnvelope(chapterGroupItemSchema.array())),
          },
        },
      },
      ...getOpenApiResponses({
        404: "No chapter with the given ID exists.",
        422: "The provided ID is not a valid UUID.",
      }),
    },
  }),
  withOptionalAuth,
  checkChapter({ unpublished: true }),
  authorizeChapterView,
  async (c) => {
    const { db, chapter } = c.var
    const rows = await db
      .selectFrom("chapterGroups")
      .innerJoin("groups", "groups.id", "chapterGroups.groupId")
      .where("chapterGroups.chapterId", "=", chapter.id)
      .where("groups.deletedAt", "is", null)
      .select(["groups.id as groupId", "groups.name", "groups.logo"])
      .orderBy("groups.name", "asc")
      .execute()

    return c.ok(
      rows.map(({ logo, ...row }) => ({
        ...row,
        logoUrl: logo === null ? null : getPublicImageUrl(logo),
      })),
    )
  },
)
