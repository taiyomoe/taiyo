import type { dataTagSymbol } from "@tanstack/react-query"
import * as stylex from "@stylexjs/stylex"
import { Monitor } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { breakpoints, colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import type { userSessionsQueryOptions } from "@/features/users/api/user-admin"
import { Pill } from "@/components/badges/pill"
import { TimeAgo } from "@/components/time/time-ago"
import { describeUserAgent } from "@/features/users/lib/user-agent"
import { m } from "@/paraglide/messages"

type UserSession = ReturnType<
  typeof userSessionsQueryOptions
>["queryKey"][typeof dataTagSymbol][number]

const styles = stylex.create({
  session: {
    padding: "0.75rem",
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
  },
  sessionIcon: {
    color: colors.mutedForeground,
    flexShrink: 0,
  },
  sessionMain: {
    gap: "0.25rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  sessionTitle: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    fontWeight: 600,
    overflowWrap: "anywhere",
  },
  // An IPv6 address has no break opportunity of its own and would run past the dialog's edge.
  sessionMeta: {
    gap: "0.75rem",
    color: colors.mutedForeground,
    display: "flex",
    flexWrap: "wrap",
    fontSize: "0.8125rem",
    overflowWrap: "anywhere",
  },
  address: {
    fontVariantNumeric: "tabular-nums",
    minWidth: 0,
  },
  // The lines are set in the type of the text they stand for, so the row is as tall as a loaded
  // one.
  titleSkeleton: {
    width: "9rem",
  },
  metaSkeleton: {
    width: "70%",
  },
  // The size of the small outline Revoke button.
  buttonSkeleton: {
    borderRadius: radius.full,
    flexShrink: 0,
    height: { default: "2rem", [breakpoints.sm]: "1.75rem" },
    width: "4.75rem",
  },
})
const iso = (value: string | Date) => new Date(value).toISOString()

/** Holds the place of one session while they load, at the size the session takes. */
export function SessionItemSkeleton() {
  return (
    <li sx={styles.session}>
      <Monitor size={20} {...stylex.props(styles.sessionIcon)} />
      <div sx={styles.sessionMain}>
        <Skeleton sx={[styles.sessionTitle, styles.titleSkeleton]} text />
        <Skeleton sx={[styles.sessionMeta, styles.metaSkeleton]} text />
      </div>
      <Skeleton sx={styles.buttonSkeleton} />
    </li>
  )
}

export function SessionItem({
  session,
  revoking,
  disabled,
  onRevoke,
}: {
  session: UserSession
  /** This session is the one being revoked. */
  revoking: boolean
  disabled: boolean
  onRevoke: () => void
}) {
  const device = describeUserAgent(session.userAgent)

  return (
    <li sx={styles.session}>
      <Monitor size={20} {...stylex.props(styles.sessionIcon)} />
      <div sx={styles.sessionMain}>
        <span sx={styles.sessionTitle}>
          {device === null ? m.sessions_unknown_device() : m.sessions_device(device)}
          {typeof session.impersonatedBy === "string" ? (
            <Pill variant="warning">{m.sessions_impersonation()}</Pill>
          ) : null}
        </span>
        <span sx={styles.sessionMeta}>
          {session.ipAddress === null || session.ipAddress === undefined ? null : (
            <span sx={styles.address}>{session.ipAddress}</span>
          )}
          <span>
            {m.sessions_signed_in()} <TimeAgo date={iso(session.createdAt)} />
          </span>
          <span>
            {m.sessions_expires()} <TimeAgo date={iso(session.expiresAt)} future />
          </span>
        </span>
      </div>
      <Button disabled={disabled} loading={revoking} onClick={onRevoke} size="sm" variant="outline">
        {m.sessions_revoke()}
      </Button>
    </li>
  )
}
