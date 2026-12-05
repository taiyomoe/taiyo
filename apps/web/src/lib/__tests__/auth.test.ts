import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"
import { m } from "../../paraglide/messages"
import {
  type AuthClient,
  type AuthError,
  createAuthActions,
  getAuthErrorMessage,
  getSocialErrorMessage,
} from "../auth"
import { sessionQueryOptions } from "../session"

const origin = "http://localhost"
const absolute = (path: string) => new URL(path, origin).href
const setup = (
  error: AuthError | null = null,
  callbackURL?: string,
  signInData?: unknown,
  failure?: Error,
) => {
  const calls: Array<{ method: string; args: unknown[] }> = []
  const navigation: string[] = []
  const reported: unknown[] = []
  const respond =
    (method: string, data?: unknown) =>
    (...args: unknown[]) => {
      calls.push({ method, args })

      return Promise.resolve({ error, data })
    }
  const client = {
    signIn: { email: respond("signIn.email", signInData), social: respond("signIn.social") },
    signUp: { email: respond("signUp.email") },
    signOut: respond("signOut"),
    requestPasswordReset: respond("requestPasswordReset"),
    resetPassword: respond("resetPassword"),
    twoFactor: {
      verifyTotp: respond("twoFactor.verifyTotp"),
      verifyBackupCode: respond("twoFactor.verifyBackupCode"),
    },
  } satisfies AuthClient
  const queryClient = new QueryClient()

  queryClient.setQueryData(sessionQueryOptions.queryKey, null)
  queryClient.setQueryData(["library"], { entries: ["from the previous account"] })

  const actions = createAuthActions({
    client,
    queryClient,
    router: {
      invalidate: () => {
        navigation.push("invalidate")

        return Promise.resolve()
      },
      navigate: ({ href }) => {
        navigation.push(`navigate ${href}`)

        return Promise.resolve()
      },
    },
    callbackURL,
    getOrigin: () => origin,
    accountState: {
      clearOnSignOut: [
        () => {
          calls.push({ method: "clearOnSignOut", args: [] })

          return failure === undefined ? Promise.resolve() : Promise.reject(failure)
        },
        () => {
          calls.push({ method: "clearOnSignOut", args: [] })

          return Promise.resolve()
        },
      ],
      reset: [
        () => {
          if (failure !== undefined) {
            throw failure
          }
        },
        () => {
          navigation.push("account changed")
        },
      ],
    },
    reportError: (reason) => {
      reported.push(reason)
    },
  })
  const hasCachedSession = () =>
    queryClient.getQueryState(sessionQueryOptions.queryKey) !== undefined
  const hasCachedLibrary = () => queryClient.getQueryState(["library"]) !== undefined

  return { actions, calls, navigation, reported, hasCachedSession, hasCachedLibrary }
}
const credentials = { email: "reader@taiyo.moe", password: "hunter22", rememberMe: true }

describe("createAuthActions", () => {
  it("signs in, drops the cached session and goes home", async () => {
    const { actions, calls, navigation, hasCachedSession } = setup()

    expect(await actions.signIn(credentials)).toEqual({ ok: true })
    expect(calls).toEqual([
      { method: "signIn.email", args: [{ ...credentials, callbackURL: absolute("/") }] },
    ])
    expect(hasCachedSession()).toBe(false)
    expect(navigation).toEqual(["account changed", "invalidate", "navigate /"])
  })

  it("comes back to the given page after signing in", async () => {
    const { actions, calls, navigation } = setup(null, "/media/1?tab=chapters")

    expect(await actions.signIn(credentials)).toEqual({ ok: true })
    expect(await actions.signInSocial("google")).toEqual({ ok: true })
    expect(calls.map((call) => call.args[0])).toEqual([
      { ...credentials, callbackURL: absolute("/media/1?tab=chapters") },
      {
        provider: "google",
        callbackURL: absolute("/media/1?tab=chapters"),
        errorCallbackURL: absolute(
          "/auth/sign-in?provider=google&redirect=%2Fmedia%2F1%3Ftab%3Dchapters",
        ),
      },
    ])
    expect(navigation).toEqual(["account changed", "invalidate", "navigate /media/1?tab=chapters"])
  })

  it("goes home instead of a page outside the site after signing in", async () => {
    const { actions, navigation } = setup(null, "//example.com/next")

    expect(await actions.signIn(credentials)).toEqual({ ok: true })
    expect(navigation).toEqual(["account changed", "invalidate", "navigate /"])
    expect(navigation.some((entry) => entry.includes("example.com"))).toBe(false)
  })

  it("starts a social sign-in that comes back home when the page is outside the site", async () => {
    const { actions, calls } = setup(null, "/\t/example.com")

    expect(await actions.signInSocial("google")).toEqual({ ok: true })
    expect(calls.map((call) => call.args[0])).toEqual([
      {
        provider: "google",
        callbackURL: absolute("/"),
        errorCallbackURL: absolute("/auth/sign-in?provider=google"),
      },
    ])
  })

  it("leaves the session alone when sign-in fails", async () => {
    const { actions, navigation, hasCachedSession } = setup({
      code: "INVALID_EMAIL_OR_PASSWORD",
      status: 401,
    })

    expect(await actions.signIn(credentials)).toEqual({
      ok: false,
      message: m.auth_error_invalid_credentials(),
    })
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("stops before the session when the account asks for a second factor", async () => {
    const { actions, navigation, hasCachedSession } = setup(null, "/settings", {
      twoFactorRedirect: true,
      twoFactorMethods: ["totp"],
    })

    expect(await actions.signIn(credentials)).toEqual({ ok: true, twoFactor: true })
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("finishes the sign-in with an authenticator or backup code", async () => {
    const { actions, calls, navigation, hasCachedSession } = setup(null, "/settings")

    expect(
      await actions.verifyTwoFactor({ code: "123456", backup: false, trustDevice: true }),
    ).toEqual({ ok: true })
    expect(
      await actions.verifyTwoFactor({ code: "abcde-fghij", backup: true, trustDevice: false }),
    ).toEqual({ ok: true })
    expect(calls).toEqual([
      { method: "twoFactor.verifyTotp", args: [{ code: "123456", trustDevice: true }] },
      {
        method: "twoFactor.verifyBackupCode",
        args: [{ code: "abcde-fghij", trustDevice: false }],
      },
    ])
    expect(hasCachedSession()).toBe(false)
    expect(navigation).toEqual([
      "account changed",
      "invalidate",
      "navigate /settings",
      "account changed",
      "invalidate",
      "navigate /settings",
    ])
  })

  it("explains a wrong second-factor code", async () => {
    const { actions, navigation } = setup({ code: "INVALID_CODE", status: 401 })

    expect(
      await actions.verifyTwoFactor({ code: "000000", backup: false, trustDevice: false }),
    ).toEqual({ ok: false, message: m.user_settings_2fa_invalid_code() })
    expect(navigation).toEqual([])
  })

  it("clears the account's state, signs out and drops the cached session", async () => {
    const { actions, calls, navigation, reported, hasCachedSession } = setup()

    expect(await actions.signOut()).toEqual({ ok: true })
    expect(calls.map(({ method }) => method)).toEqual([
      "clearOnSignOut",
      "clearOnSignOut",
      "signOut",
    ])
    expect(hasCachedSession()).toBe(false)
    expect(navigation).toEqual(["account changed", "invalidate"])
    expect(reported).toEqual([])
  })

  it("reports a reset that fails and still runs the others and signs out", async () => {
    const failure = new Error("push subscription gone")
    const { actions, calls, navigation, reported, hasCachedSession } = setup(
      null,
      undefined,
      undefined,
      failure,
    )

    expect(await actions.signOut()).toEqual({ ok: true })
    expect(calls.map(({ method }) => method)).toEqual([
      "clearOnSignOut",
      "clearOnSignOut",
      "signOut",
    ])
    expect(hasCachedSession()).toBe(false)
    expect(navigation).toEqual(["account changed", "invalidate"])
    expect(reported).toEqual([failure, failure])
  })

  it("drops every cached query when signing in", async () => {
    const { actions, hasCachedLibrary } = setup()

    expect(hasCachedLibrary()).toBe(true)
    expect(await actions.signIn(credentials)).toEqual({ ok: true })
    expect(hasCachedLibrary()).toBe(false)
  })

  it("drops every cached query when signing out", async () => {
    const { actions, hasCachedLibrary } = setup()

    expect(hasCachedLibrary()).toBe(true)
    expect(await actions.signOut()).toEqual({ ok: true })
    expect(hasCachedLibrary()).toBe(false)
  })

  it("keeps the cache when sign-in fails", async () => {
    const { actions, hasCachedLibrary } = setup({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 })

    expect(await actions.signIn(credentials)).toEqual({
      ok: false,
      message: m.auth_error_invalid_credentials(),
    })
    expect(hasCachedLibrary()).toBe(true)
  })

  it("keeps the session when sign-out fails", async () => {
    const { actions, navigation, hasCachedSession } = setup({ status: 500 })

    expect(await actions.signOut()).toEqual({ ok: false, message: m.error_server() })
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("clears nothing meant for sign-out when signing in", async () => {
    const { actions, calls } = setup()

    expect(await actions.signIn(credentials)).toEqual({ ok: true })
    expect(calls.map(({ method }) => method)).toEqual(["signIn.email"])
  })

  it("sends the captcha token with a sign-up and leaves the session alone", async () => {
    const { actions, calls, navigation, hasCachedSession } = setup()
    const values = { name: "Reader", email: "reader@taiyo.moe", password: "hunter22" }

    expect(await actions.signUp(values, { captchaToken: "token" })).toEqual({ ok: true })
    expect(await actions.signUp(values, { captchaToken: null })).toEqual({ ok: true })
    expect(calls.map((call) => call.args)).toEqual([
      [{ ...values, callbackURL: absolute("/") }, { headers: { "x-captcha-response": "token" } }],
      [{ ...values, callbackURL: absolute("/") }, { headers: {} }],
    ])
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("sends the captcha token and the reset page with a password reset request", async () => {
    const { actions, calls, navigation, hasCachedSession } = setup()
    const redirectTo = absolute("/auth/reset-password")

    expect(
      await actions.requestPasswordReset("reader@taiyo.moe", { captchaToken: "token", redirectTo }),
    ).toEqual({ ok: true })
    expect(calls).toEqual([
      {
        method: "requestPasswordReset",
        args: [
          { email: "reader@taiyo.moe", redirectTo },
          { headers: { "x-captcha-response": "token" } },
        ],
      },
    ])
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("resets the password without signing in", async () => {
    const { actions, calls, navigation, hasCachedSession } = setup()
    const values = { newPassword: "hunter2222", token: "reset-token" }

    expect(await actions.resetPassword(values)).toEqual({ ok: true })
    expect(calls).toEqual([{ method: "resetPassword", args: [values] }])
    expect(hasCachedSession()).toBe(true)
    expect(navigation).toEqual([])
  })

  it("explains an expired reset link", async () => {
    const { actions } = setup({ code: "INVALID_TOKEN", status: 400 })

    expect(await actions.resetPassword({ newPassword: "hunter2222", token: "old" })).toEqual({
      ok: false,
      message: m.auth_error_reset_link_invalid(),
    })
  })

  it("starts a social sign-in that comes back home", async () => {
    const { actions, calls } = setup()

    expect(await actions.signInSocial("discord")).toEqual({ ok: true })
    expect(calls).toEqual([
      {
        method: "signIn.social",
        args: [
          {
            provider: "discord",
            callbackURL: absolute("/"),
            errorCallbackURL: absolute("/auth/sign-in?provider=discord"),
          },
        ],
      },
    ])
  })
})

describe("getAuthErrorMessage", () => {
  it.each([
    [{ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 }, m.auth_error_invalid_credentials()],
    [{ code: "EMAIL_NOT_VERIFIED", status: 403 }, m.auth_error_email_not_verified()],
    [
      { code: "VERIFICATION_EMAIL_ALREADY_SENT", status: 403 },
      m.auth_error_verification_email_already_sent(),
    ],
    [{ code: "USER_ALREADY_EXISTS", status: 422 }, m.auth_error_email_taken()],
    [{ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", status: 422 }, m.auth_error_email_taken()],
    [{ code: "MISSING_RESPONSE", status: 400 }, m.auth_error_captcha()],
    [{ code: "VERIFICATION_FAILED", status: 403 }, m.auth_error_captcha()],
    [{ code: "INVALID_TOKEN", status: 400 }, m.error_auth_invalid_token()],
    [
      { code: "INVALID_USERNAME_OR_PASSWORD", status: 401 },
      m.error_auth_invalid_username_credentials(),
    ],
    [{ code: "BANNED_USER", status: 403 }, m.auth_error_social_banned()],
    [{ code: "FORBIDDEN_TARGET", status: 403 }, m.user_admin_forbidden()],
    [{ status: 429 }, m.auth_error_rate_limited()],
    [{ code: "SOMETHING_NEW", status: 400 }, m.error_api_bad_request()],
    [{ code: "SOMETHING_NEW", status: 418 }, m.error_generic()],
    [{ status: 500 }, m.error_server()],
    [{ status: 0 }, m.error_network()],
  ])("maps %o to a message", (error, message) => {
    expect(getAuthErrorMessage(error)).toBe(message)
  })
})

describe("getSocialErrorMessage", () => {
  it.each([
    [
      "account_already_linked_to_different_user",
      "discord",
      m.auth_error_social_linked_elsewhere({ provider: m.global_discord() }),
    ],
    ["state_mismatch", "google", m.auth_error_social_session({ provider: m.global_google() })],
    ["TOKEN_EXPIRED", undefined, m.error_auth_token_expired()],
    [
      "brand_new",
      undefined,
      m.auth_error_social_unknown({ provider: "Google/Discord", code: "brand_new" }),
    ],
  ] as const)("maps %s from %s to a message", (code, provider, message) => {
    expect(getSocialErrorMessage(code, provider)).toBe(message)
  })
})
