import type { LinkProps } from "@tanstack/react-router"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { Card } from "@taiyomoe/ui/components/ui/card"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { Pill } from "@/components/badges/pill"
import { homeStyles } from "@/features/dashboard/components/home/home-styles"
import { formatNumber } from "@/features/dashboard/lib/format"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  queue: {
    padding: "1.25rem",
    gap: "1rem",
    textDecoration: "none",
    alignItems: "center",
    color: colors.foreground,
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  queueText: {
    gap: "0.125rem",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  queueLabel: {
    color: colors.mutedForeground,
    fontSize: "0.875rem",
  },
})

export function QueueCard({
  count,
  label,
  icon,
  to,
}: {
  count: number
  label: string
  icon: ReactNode
  to: NonNullable<LinkProps["to"]>
}) {
  return (
    <Card render={<Link to={to} />} sx={styles.queue}>
      <span sx={homeStyles.icon}>{icon}</span>
      <span sx={styles.queueText}>
        <span sx={homeStyles.statValue}>{formatNumber(count)}</span>
        <span sx={styles.queueLabel}>{label}</span>
      </span>
      {count > 0 ? <Pill variant="warning">{m.home_overview_waiting()}</Pill> : null}
    </Card>
  )
}
