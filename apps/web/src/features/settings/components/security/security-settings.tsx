import type { ReactNode } from "react"
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import { useQuery } from "@tanstack/react-query"
import type { Session } from "@/lib/session"
import { myAccountsQueryOptions, mySessionsQueryOptions } from "@/features/settings/api/account"
import { PasswordSection } from "@/features/settings/components/security/password-section"
import { SessionsSection } from "@/features/settings/components/security/sessions-section"
import { TwoFactorSection } from "@/features/settings/components/security/two-factor-section"
import { settingsStyles } from "@/features/settings/components/settings-styles"

export function SecuritySettings({
  session,
  fallback = null,
}: {
  session: Session
  fallback?: ReactNode
}) {
  const accounts = useQuery(myAccountsQueryOptions)
  const sessions = useQuery(mySessionsQueryOptions)

  // Whether the user has a password decides which password form shows, and the form for changing
  // one is two fields taller than the skeleton could guess, which pushed the two-factor and sessions
  // sections down when it landed. Both requests start with the tab's code (see `PrefetchSecurity`),
  // so the tab keeps its skeleton until they settle and then renders every section at its final
  // size. A failed request still renders, with its section's own loading or error state.
  if (accounts.isPending || sessions.isPending) {
    return fallback
  }

  const hasPassword =
    accounts.data === undefined
      ? null
      : accounts.data.some((account) => account.providerId === "credential")

  return (
    <div sx={settingsStyles.stack}>
      <PasswordSection hasPassword={hasPassword} />
      <TwoFactorSection
        enabled={session.user.twoFactorEnabled === true}
        hasPassword={hasPassword}
      />
      <SessionsSection currentToken={session.session.token} />
    </div>
  )
}
