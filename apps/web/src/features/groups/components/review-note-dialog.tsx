import type { ReactNode } from "react"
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
import { Field, FieldLabel, FieldMessage } from "@taiyomoe/ui/components/ui/field"
import { Textarea } from "@taiyomoe/ui/components/ui/textarea"
import { useState } from "react"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

export type ReviewNoteRequest = {
  title: ReactNode
  description: string
  label: string
  hint?: string | undefined
  placeholder: string
  /** Asks for a note before confirming. */
  required: boolean
  confirmLabel: string
  destructive: boolean
}

const NOTE_MAX = 2000
const styles = stylex.create({
  title: {
    overflowWrap: "anywhere",
  },
  form: {
    display: "contents",
  },
  fields: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
})

/** Confirms a review decision, with the note it leaves for the requester or the team. */
export function ReviewNoteDialog({
  request,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  request: ReviewNoteRequest | null
  pending: boolean
  error: string | null
  onConfirm: (note: string) => void
  onClose: () => void
}) {
  // Rendered from the last request while the dialog plays its exit animation, so its title,
  // label and button don't empty out as it fades.
  const [shown] = useHeldValue(request)
  const [note, setNote] = useState("")
  const [touched, setTouched] = useState(false)
  const missing = shown?.required === true && note.trim() === ""

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          setNote("")
          setTouched(false)
        }
      }}
      open={request !== null}
    >
      <DialogPopup>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            setTouched(true)

            if (!missing) {
              onConfirm(note.trim())
            }
          }}
          sx={styles.form}
        >
          <DialogHeader>
            <DialogTitle sx={styles.title}>{shown?.title}</DialogTitle>
            <DialogDescription>{shown?.description}</DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div sx={styles.fields}>
              <ErrorAlert message={error} />
              <Field invalid={touched && missing}>
                <FieldLabel>{shown?.label}</FieldLabel>
                <Textarea
                  maxLength={NOTE_MAX}
                  onBlur={() => {
                    setTouched(true)
                  }}
                  onChange={(event) => {
                    setNote(event.target.value)
                  }}
                  placeholder={shown?.placeholder}
                  rows={4}
                  value={note}
                />
                {/* Leaving the note blurs it, and clicking Confirm is what usually does: the error
                    takes the hint's line, held even without a hint, instead of growing the
                    dialog between press and release. */}
                {shown?.required === true || shown?.hint !== undefined ? (
                  <FieldMessage
                    description={shown.hint}
                    error={touched && missing ? m.review_reject_note_required() : null}
                  />
                ) : null}
              </Field>
            </div>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {m.cancel()}
            </DialogClose>
            <Button
              loading={pending}
              type="submit"
              variant={shown?.destructive === true ? "destructive" : "default"}
            >
              {shown?.confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
