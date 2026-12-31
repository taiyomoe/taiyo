import * as stylex from "@stylexjs/stylex"

/**
 * Below this width the auth column is narrower than the 300px of Turnstile's flexible widget, and
 * `useCaptchaSize` switches to the compact one. Keep the two in step.
 */
export const captchaQueries = stylex.defineConsts({
  compact: "@media (width < 22.25rem)",
})
