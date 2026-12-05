import * as stylex from "@stylexjs/stylex"
import { authClient } from "@taiyomoe/auth/client"
import { Eye } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { useMutation } from "@tanstack/react-query"
import { renderWithName } from "@/components/user-name/with-name"
import { unwrapAuth } from "@/features/users/api/user-admin"
import { useOptionalSession } from "@/lib/session"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  bar: {
    padding: "0.375rem",
    borderColor: `color-mix(in srgb, ${colors.warning} 45%, ${colors.border})`,
    borderRadius: radius.full,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.625rem",
    alignItems: "center",
    backgroundColor: `color-mix(in srgb, ${colors.warning} 14%, ${colors.popover})`,
    boxShadow: shadows.overlay,
    color: colors.foreground,
    display: "flex",
    fontSize: "0.875rem",
    fontWeight: 500,
    paddingInlineStart: "0.875rem",
    position: "fixed",
    zIndex: 45,
    // Clear of the home indicator and of a notch on a phone held sideways.
    bottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
    left: "max(1rem, env(safe-area-inset-left, 0px))",
    // A percentage of the viewport without its scrollbar, which `100vw` would include.
    maxWidth: "calc(100% - 2 * max(1rem, env(safe-area-inset-left, 0px)))",
  },
  icon: {
    color: colors.warning,
    flexShrink: 0,
  },
  name: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
})

export function ImpersonationBar() {
  const current = useOptionalSession()
  const stopImpersonating = useMutation({
    mutationFn: () => unwrapAuth(authClient.admin.stopImpersonating()),
    onSuccess: () => {
      window.location.assign("/dashboard/users")
    },
  })

  if (typeof current?.session.impersonatedBy !== "string") {
    return null
  }

  return (
    <div role="status" sx={styles.bar}>
      <Eye size={16} {...stylex.props(styles.icon)} />
      <span sx={styles.name}>
        {renderWithName(m.impersonation_active, {
          displayUsername: current.user.displayUsername ?? current.user.name,
          nameEffect: current.user.nameEffect,
        })}
      </span>
      <Button
        disabled={stopImpersonating.isPending}
        onClick={() => {
          stopImpersonating.mutate()
        }}
        size="xs"
        variant="outline"
      >
        {m.impersonation_stop()}
      </Button>
    </div>
  )
}
