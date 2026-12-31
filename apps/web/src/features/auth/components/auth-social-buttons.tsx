import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, text } from "@taiyomoe/ui/styles/tokens.stylex"
import type { SocialProvider } from "@/lib/auth"
import { DiscordButton } from "@/features/auth/components/discord-button"
import { GoogleButton } from "@/features/auth/components/google-button"
import { LastUsed } from "@/features/auth/components/last-used"
import { useLastLoginMethod } from "@/features/auth/hooks/use-last-login-method"

const styles = stylex.create({
  root: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
  },
  providers: {
    gap: "0.75rem",
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  // Two buttons share a 264px row on a 320px phone, and a label never wraps in a button: below a
  // 384px screen the label and its gap tighten so "Discord" still fits beside its logo.
  provider: {
    gap: { default: "0.5rem", [breakpoints.xs]: "0.75rem" },
    fontSize: { default: text.base, [breakpoints.xs]: text.lg },
    fontWeight: 500,
    height: "3rem",
  },
  divider: {
    gap: "0.875rem",
    alignItems: "center",
    display: "flex",
  },
  rule: {
    flex: "1",
    backgroundColor: `color-mix(in srgb, ${scene.paper} 10%, transparent)`,
    height: 1,
  },
  label: {
    color: `color-mix(in srgb, ${scene.paper} 40%, transparent)`,
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
})

export const AuthSocialButtons = ({
  label,
  pending,
  disabled,
  onSelect,
}: {
  label: string
  pending: SocialProvider | null
  disabled: boolean
  onSelect: (provider: SocialProvider) => void
}) => {
  const lastUsed = useLastLoginMethod()

  return (
    <div sx={styles.root}>
      <div sx={styles.providers}>
        <LastUsed active={lastUsed === "google"}>
          <GoogleButton
            sx={styles.provider}
            loading={pending === "google"}
            disabled={disabled}
            onClick={() => {
              onSelect("google")
            }}
          />
        </LastUsed>
        <LastUsed active={lastUsed === "discord"}>
          <DiscordButton
            sx={styles.provider}
            loading={pending === "discord"}
            disabled={disabled}
            onClick={() => {
              onSelect("discord")
            }}
          />
        </LastUsed>
      </div>
      <div sx={styles.divider}>
        <span sx={styles.rule} />
        <span sx={styles.label}>{label}</span>
        <span sx={styles.rule} />
      </div>
    </div>
  )
}
