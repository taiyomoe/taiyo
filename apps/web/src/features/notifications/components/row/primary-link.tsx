import type { Sx } from "@taiyomoe/ui/styles/sx"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { useQuery } from "@tanstack/react-query"
import type { Notification } from "@/features/notifications/api/notifications"
import { kindOf } from "@/features/notifications/lib/notification-kinds"
import { sessionQueryOptions } from "@/lib/session"
import { notificationRowStyles as styles } from "./notification-row-styles"

/** The link that opens the notification: it covers the whole row. */
export function PrimaryLink({
  notification,
  onOpen,
  onRead,
  onShowFollowers,
  children,
  sx,
}: {
  notification: Notification
  onOpen: () => void
  onRead?: () => void
  onShowFollowers?: (() => void) | undefined
  children: ReactNode
  sx?: Sx
}) {
  const { data: session } = useQuery({ ...sessionQueryOptions, staleTime: "static" })
  const button = (onClick: () => void) => (
    <button
      {...stylex.props(styles.primary, styles.primaryButton, sx)}
      data-primary=""
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )

  if (
    notification.type === "FOLLOW" &&
    notification.actors.count > 1 &&
    onShowFollowers !== undefined
  ) {
    return button(() => {
      onOpen()
      onShowFollowers()
    })
  }

  // Once what it was about is gone, opening it only marks it read.
  return (
    kindOf(notification).link(
      notification,
      { ...stylex.props(styles.primary, sx), onClick: onOpen, "data-primary": "", children },
      session?.user.username ?? "",
    ) ?? button(onRead ?? onOpen)
  )
}
