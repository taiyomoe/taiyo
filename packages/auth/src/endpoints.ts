import { adminAudit, type AuditActionEntry, authAudit, userAudit } from "@taiyomoe/audit"

export const AUTH_BASE_PATH = "/api/auth"

type AuthEndpoint = {
  /** What the api records for a request to it. */
  audit: AuditActionEntry
  /**
   * Who it acts on: by default the signed-in user, or the user it signs in; `requested`, the user an
   * admin names in the body (`userId`) or the query (`id`); `created`, the user it returns.
   */
  target?: "requested" | "created"
  /** Its response body carries the user it signs in or creates. */
  returnsUser?: true
  /** The sign-in method recorded with the target. */
  method?: string
  /** It changes the target, so the api records the target before and after. */
  snapshot?: true
  /** What an admin needs on the target, checked before Better Auth's own role check. */
  permission?: "user.impersonate" | "user.manageSessions" | "user.setPassword"
}

/** The Better Auth endpoints the api audits, by path relative to {@link AUTH_BASE_PATH}. */
export const authEndpoints: Partial<Record<string, AuthEndpoint>> = {
  "/sign-up/email": { audit: authAudit.SIGN_UP, returnsUser: true, method: "email" },
  "/sign-in/email": { audit: authAudit.SIGN_IN, returnsUser: true, method: "email" },
  "/sign-in/username": { audit: authAudit.SIGN_IN, returnsUser: true, method: "username" },
  "/sign-in/social": { audit: authAudit.SOCIAL_SIGN_IN_START },
  "/sign-in/magic-link": { audit: authAudit.MAGIC_LINK_REQUEST },
  "/magic-link/verify": { audit: authAudit.SIGN_IN, method: "magic-link" },
  "/callback/:id": { audit: authAudit.SIGN_IN },
  "/sign-out": { audit: authAudit.SIGN_OUT },
  "/verify-email": { audit: authAudit.EMAIL_VERIFY, snapshot: true },
  "/send-verification-email": { audit: authAudit.VERIFICATION_EMAIL_SEND },
  "/request-password-reset": { audit: authAudit.PASSWORD_RESET_REQUEST },
  "/reset-password": { audit: authAudit.PASSWORD_RESET },
  "/change-password": { audit: authAudit.PASSWORD_CHANGE },
  "/verify-password": { audit: authAudit.PASSWORD_VERIFY },
  "/change-email": { audit: authAudit.EMAIL_CHANGE, snapshot: true },
  "/update-session": { audit: authAudit.SESSION_UPDATE },
  "/revoke-session": { audit: authAudit.SESSION_REVOKE },
  "/revoke-sessions": { audit: authAudit.SESSIONS_REVOKE },
  "/revoke-other-sessions": { audit: authAudit.OTHER_SESSIONS_REVOKE },
  "/link-social": { audit: authAudit.ACCOUNT_LINK },
  "/unlink-account": { audit: authAudit.ACCOUNT_UNLINK },
  "/two-factor/enable": { audit: authAudit.TWO_FACTOR_ENABLE },
  "/two-factor/disable": { audit: authAudit.TWO_FACTOR_DISABLE },
  "/two-factor/verify-totp": { audit: authAudit.TWO_FACTOR_VERIFY },
  "/two-factor/verify-backup-code": { audit: authAudit.TWO_FACTOR_VERIFY },
  "/two-factor/generate-backup-codes": { audit: authAudit.BACKUP_CODES_GENERATE },
  "/refresh-token": { audit: authAudit.TOKEN_REFRESH },
  "/get-access-token": { audit: authAudit.ACCESS_TOKEN_READ },
  "/update-user": { audit: userAudit.PROFILE_UPDATE, snapshot: true },
  "/delete-user": { audit: userAudit.DELETE },
  "/delete-user/callback": { audit: userAudit.DELETE },
  "/admin/create-user": { audit: adminAudit.USER_CREATE, target: "created", returnsUser: true },
  "/admin/update-user": { audit: adminAudit.USER_UPDATE, target: "requested", snapshot: true },
  "/admin/remove-user": { audit: adminAudit.USER_REMOVE, target: "requested" },
  "/admin/set-role": { audit: adminAudit.ROLE_SET, target: "requested", snapshot: true },
  "/admin/ban-user": { audit: adminAudit.USER_BAN, target: "requested", snapshot: true },
  "/admin/unban-user": { audit: adminAudit.USER_UNBAN, target: "requested", snapshot: true },
  "/admin/impersonate-user": {
    audit: adminAudit.USER_IMPERSONATE,
    target: "requested",
    permission: "user.impersonate",
  },
  "/admin/stop-impersonating": { audit: adminAudit.IMPERSONATION_STOP },
  "/admin/revoke-user-session": {
    audit: adminAudit.USER_SESSION_REVOKE,
    target: "requested",
    permission: "user.manageSessions",
  },
  "/admin/revoke-user-sessions": {
    audit: adminAudit.USER_SESSIONS_REVOKE,
    target: "requested",
    permission: "user.manageSessions",
  },
  "/admin/set-user-password": {
    audit: adminAudit.USER_PASSWORD_SET,
    target: "requested",
    permission: "user.setPassword",
  },
  "/admin/list-users": { audit: adminAudit.USER_LIST },
  "/admin/get-user": { audit: adminAudit.USER_GET, target: "requested" },
  "/admin/list-user-sessions": {
    audit: adminAudit.USER_SESSIONS_LIST,
    target: "requested",
    permission: "user.manageSessions",
  },
}
