import type { GroupMembershipRole } from "@taiyomoe/db/constants"
import { createCheck, type DataAtPath, type RulesPaths } from "permix"
import type { Actor, PermissionsDefinition } from "./definition"
import { buildRules, getChapterGroupIds, toRole } from "./rules"

export type Permissions = ReturnType<typeof createCheck<PermissionsDefinition>>

type PermissionPath = RulesPaths<PermissionsDefinition>

export type StaticPermissionPath = {
  [P in PermissionPath]: DataAtPath<PermissionsDefinition, P> extends [] ? P : never
}[PermissionPath]

export const createPermissions = (actor: Actor | null) =>
  createCheck<PermissionsDefinition>(buildRules(actor))

/** Whether a chapter credited to these groups goes live without review. */
export const publishesChapter = (can: Permissions, groupIds: readonly string[]) =>
  can("chapter.publish") || groupIds.some((id) => can("group.uploadChapters", { id }))

export const allows = (actor: Actor | null, path: StaticPermissionPath) => {
  const rules: Partial<Record<string, Partial<Record<string, unknown>>>> = buildRules(actor)
  const [entity = "", action = ""] = path.split(".")

  return rules[entity]?.[action] === true
}

/**
 * Whether the group may lose `member` as an owner (they leave, step down or are removed),
 * given how many owners it has now. Only admins may take away its last owner, which makes
 * the group claimable again.
 */
export const canLoseOwner = (
  can: Permissions,
  member: { role: GroupMembershipRole },
  owners: number,
) => member.role !== "OWNER" || owners > 1 || can("group.removeLastOwner")

export type * from "./definition"

export { getChapterGroupIds, toRole }

/** @internal Exported for its tests. */
export { buildRules }
