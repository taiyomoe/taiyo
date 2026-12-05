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

export const allows = (actor: Actor | null, path: StaticPermissionPath) => {
  const rules: Partial<Record<string, Partial<Record<string, unknown>>>> = buildRules(actor)
  const [entity = "", action = ""] = path.split(".")

  return rules[entity]?.[action] === true
}

export type * from "./definition"

export { getChapterGroupIds, toRole }

/** @internal Exported for its tests. */
export { buildRules }
