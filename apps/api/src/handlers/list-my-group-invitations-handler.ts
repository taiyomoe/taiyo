import { GROUP_PERMISSIONS, sql } from "@taiyomoe/db"
import { getPublicImageUrl } from "@taiyomoe/s3"
import { Hono } from "hono"
import { describeRoute, resolver } from "hono-openapi"
import z from "zod"
import { withAuth } from "../middlewares/with-auth-middleware"
import { getOpenApiResponses } from "../utils/openapi-helper"
import { apiSuccessEnvelope, groupSummarySchema, userSummarySchema } from "../utils/schemas"

const invitationSchema = z.object({
  id: z.uuid().meta({ description: "The ID of the invitation." }),
  permissions: z
    .enum(GROUP_PERMISSIONS)
    .array()
    .meta({
      description: "The permissions you get in the group if you accept.",
      example: ["UPLOAD_CHAPTERS", "EDIT_CHAPTERS"],
    }),
  group: groupSummarySchema.meta({ description: "The group you are invited to." }),
  inviter: userSummarySchema.meta({ description: "The user who invited you." }),
  expiresAt: z.iso.datetime().meta({ description: "When the invitation expires." }),
  createdAt: z.iso.datetime().meta({ description: "When the invitation was sent." }),
})

export const listMyGroupInvitationsHandler = new Hono().get(
  "/me/group-invitations",
  describeRoute({
    summary: "List my group invitations",
    description:
      "Lists the invitations to join a group that you have not answered yet and that have not expired, newest first.\n\n**Authentication:** signed-in user.",
    tags: ["Group members"],
    responses: {
      200: {
        description: "Your pending group invitations.",
        content: {
          "application/json": { schema: resolver(apiSuccessEnvelope(invitationSchema.array())) },
        },
      },
      ...getOpenApiResponses({ 401: true, 403: true }),
    },
  }),
  withAuth(),
  async (c) => {
    const { db, user } = c.var
    const rows = await db
      .selectFrom("groupInvitations")
      .innerJoin("groups", "groups.id", "groupInvitations.groupId")
      .innerJoin("users as inviter", "inviter.id", "groupInvitations.inviterId")
      .select([
        "groupInvitations.id",
        "groupInvitations.permissions",
        "groupInvitations.expiresAt",
        "groupInvitations.createdAt",
        "groups.id as groupId",
        "groups.name as groupName",
        "groups.logo as groupLogo",
        "inviter.id as inviterId",
        "inviter.username as inviterUsername",
        "inviter.displayUsername as inviterDisplayUsername",
        "inviter.image as inviterImage",
        "inviter.nameEffect as inviterNameEffect",
        "inviter.avatarBorder as inviterAvatarBorder",
      ])
      .where("groupInvitations.inviteeId", "=", user.id)
      .where("groupInvitations.status", "=", "PENDING")
      .where("groupInvitations.expiresAt", ">", sql<Date>`CURRENT_TIMESTAMP`)
      .where("groups.deletedAt", "is", null)
      .orderBy("groupInvitations.createdAt", "desc")
      .execute()

    return c.ok(
      rows.map((row) => ({
        id: row.id,
        permissions: row.permissions,
        group: {
          id: row.groupId,
          name: row.groupName,
          logoUrl: row.groupLogo === null ? null : getPublicImageUrl(row.groupLogo),
        },
        inviter: {
          id: row.inviterId,
          username: row.inviterUsername,
          displayUsername: row.inviterDisplayUsername,
          image: row.inviterImage,
          nameEffect: row.inviterNameEffect,
          avatarBorder: row.inviterAvatarBorder,
        },
        expiresAt: row.expiresAt,
        createdAt: row.createdAt,
      })),
    )
  },
)
