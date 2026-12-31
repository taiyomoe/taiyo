import type { ReactNode, RefObject } from "react"
import * as stylex from "@stylexjs/stylex"
import { Button } from "@taiyomoe/ui/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@taiyomoe/ui/components/ui/dialog"
import { Field, FieldLabel } from "@taiyomoe/ui/components/ui/field"
import { PasswordInput } from "@taiyomoe/ui/components/ui/password-input"
import { useEffect, useRef, useState } from "react"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { settingsStyles } from "@/features/settings/components/settings-styles"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  contents: {
    display: "contents",
  },
})

/** Asks for the password before a sensitive change, or just for confirmation when there is none. */
export function PasswordConfirmDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  confirmDisabled = false,
  hasPassword,
  pending,
  error,
  onConfirm,
  onClose,
  open = true,
  initialFocus,
  children,
}: {
  title: string
  description: string
  confirmLabel: ReactNode
  destructive?: boolean
  confirmDisabled?: boolean
  hasPassword: boolean
  pending: boolean
  error: string | null
  onConfirm: (password: string | undefined) => void
  /** Called once the dialog has closed and finished animating out. */
  onClose: () => void
  /** False closes the dialog the way dismissing it does. */
  open?: boolean
  /** What takes focus on open, instead of the password field. */
  initialFocus?: RefObject<HTMLElement | null>
  children?: ReactNode
}) {
  const [dismissed, setDismissed] = useState(false)
  const [password, setPassword] = useState("")
  // The mutation only reports pending after a tick, so a double click would confirm twice.
  const submitted = useRef(false)

  useEffect(() => {
    if (!pending) {
      submitted.current = false
    }
  }, [pending, error])

  return (
    <Dialog
      onOpenChange={(next) => {
        setDismissed(!next)
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          onClose()
        }
      }}
      open={open && !dismissed}
    >
      <DialogPopup initialFocus={initialFocus}>
        <form
          sx={styles.contents}
          onSubmit={(event) => {
            event.preventDefault()

            if (!submitted.current) {
              submitted.current = true
              onConfirm(hasPassword ? password : undefined)
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div sx={settingsStyles.form}>
              {children}
              {hasPassword ? (
                <Field>
                  <FieldLabel>{m.global_password()}</FieldLabel>
                  <PasswordInput
                    autoComplete="current-password"
                    autoFocus={initialFocus === undefined}
                    onChange={(event) => {
                      setPassword(event.target.value)
                    }}
                    required
                    value={password}
                  />
                </Field>
              ) : null}
              <ErrorAlert message={error} />
            </div>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{m.cancel()}</DialogClose>
            <Button
              disabled={confirmDisabled || (hasPassword && password === "")}
              loading={pending}
              type="submit"
              variant={destructive ? "destructive" : "default"}
            >
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
