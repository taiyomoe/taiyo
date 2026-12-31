import type { Sx } from "@taiyomoe/ui/styles/sx"
import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { AlertCircle } from "@taiyomoe/ui/components/icons"
import { Alert, AlertTitle } from "@taiyomoe/ui/components/ui/alert"
import { colors } from "@taiyomoe/ui/styles/tokens.stylex"

const styles = stylex.create({
  status: {
    margin: 0,
    overflowWrap: "anywhere",
    minWidth: 0,
  },
  error: {
    color: colors.destructiveForeground,
  },
})

/**
 * A request's error: one no field owns, so it can't take a field's held line (`FieldMessage`).
 *
 * It appears right after a click on a submit button, so it must not move that button:
 *
 * - In a dialog it sits in the body, above the footer, and the dialog viewport grows the popup
 *   upward from a fixed bottom edge (see `dialog.tsx`), so the footer stays under the pointer.
 * - On a page, which grows downward, it goes under the row of the submit button (see
 *   `comment-composer.tsx`, or `SettingsSection`'s `status`), where it pushes nothing the user is
 *   about to press.
 * - When that row already has a line of text beside its buttons (a summary, a confirmation), the
 *   error takes that line instead: see `ErrorStatus`.
 *
 * `data-request-error` lets a centred layout hold the alert's room (see `auth-screen.tsx`).
 */
export const ErrorAlert = ({ message }: { message: string | null }) =>
  message !== null && message !== "" ? (
    <Alert data-request-error="" variant="error">
      <AlertCircle />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  ) : null

/**
 * The line of text beside a footer's buttons: what `children` say, or the request's error in
 * their place.
 *
 * The error swaps in on the same line instead of adding a block above the buttons, so the button
 * that was just pressed stays where it is. Give the row `alignItems: "baseline"`, so an error that
 * wraps onto more lines grows the row downward and leaves the buttons in place; in a footer stuck
 * to the bottom of the screen, which grows upward, align on the last baseline instead. Keyed apart from the regular text, the error mounts as a fresh `role="alert"` node, which
 * screen readers announce reliably.
 */
export function ErrorStatus({
  error,
  children,
  sx,
}: {
  error: string | null
  children?: ReactNode
  sx?: Sx
}) {
  return error === null || error === "" ? (
    <span key="status" sx={[styles.status, sx]}>
      {children}
    </span>
  ) : (
    <span key="error" role="alert" sx={[styles.status, sx, styles.error]}>
      {error}
    </span>
  )
}
