import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@taiyomoe/ui/components/ui/card"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"

const styles = stylex.create({
  panel: {
    paddingTop: 0,
  },
  // A column, so the status sits under the buttons rather than beside them.
  footer: {
    gap: "0.75rem",
    paddingBlock: "1rem",
    alignItems: "stretch",
    flexDirection: "column",
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
  },
  // Without a footer, the status closes the panel. A flex gap, unlike a margin, takes no room
  // while the status renders nothing.
  body: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
})

export function SettingsSection({
  title,
  description,
  action,
  footer,
  status,
  children,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  /**
   * What the section's last request came to: an `ErrorAlert`, a confirmation. It shows under the
   * footer's buttons (or at the end of the panel, without a footer), where it pushes nothing the
   * user is about to press: above the fields, it moved the button that was just pressed.
   */
  status?: ReactNode
  children?: ReactNode
}) {
  const inFooter = footer !== undefined

  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2 />}>{title}</CardTitle>
        {description === undefined ? null : <CardDescription>{description}</CardDescription>}
        {action === undefined ? null : <CardAction>{action}</CardAction>}
      </CardHeader>
      {children === undefined ? null : (
        <CardPanel sx={styles.panel}>
          {status === undefined || inFooter ? (
            children
          ) : (
            <div sx={styles.body}>
              {children}
              {status}
            </div>
          )}
        </CardPanel>
      )}
      {inFooter ? (
        <CardFooter sx={styles.footer}>
          {footer}
          {status}
        </CardFooter>
      ) : null}
    </Card>
  )
}
