import { defineErrorCodes } from "better-auth"

/** The codes the `createAuth` endpoint hook answers with, on top of Better Auth's own. */
export const AUTH_HOOK_ERROR_CODES = defineErrorCodes({
  FORBIDDEN_TARGET: "You can't do this for this user",
  INVALID_USER_ID: "Invalid user id",
  CANNOT_UNLINK_PASSWORD: "Change or reset your password instead",
  VERIFICATION_EMAIL_ALREADY_SENT: "Verification email already sent",
})

export type AuthHookErrorCode = keyof typeof AUTH_HOOK_ERROR_CODES
