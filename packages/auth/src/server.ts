import type { AccountDeletion, Auth, AuthEmail, Session, User } from "./config"

export { createAuth } from "./config"

export * from "./endpoints"

/** @internal Exported for its tests. */
export { captchaEndpoints, deleteUserPasswordLimit, rateLimitRules } from "./config"

export * from "./utils/before-user-created-hook"

export * from "./utils/normalize-display-name"

export * from "./utils/normalize-username"

export type { AccountDeletion, Auth, AuthEmail, Session, User }
