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
import { useState } from "react"
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { DateTimePicker } from "@/components/fields/date-time-picker"
import { useScheduleChapter } from "@/features/uploads/api/submissions"
import { useHeldValue } from "@/hooks/use-held-value"
import { useNow } from "@/hooks/use-now"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

type ScheduledChapter = { id: string; number: number; publishAt: string }

const styles = stylex.create({
  form: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
})

function RescheduleForm({ chapter, onDone }: { chapter: ScheduledChapter; onDone: () => void }) {
  const schedule = useScheduleChapter()
  const [date, setDate] = useState(() => new Date(chapter.publishAt))
  const [attempted, setAttempted] = useState(false)
  const now = useNow()
  const past = date.getTime() <= now

  return (
    <>
      <DialogHeader>
        <DialogTitle>{m.upcoming_reschedule_title({ number: chapter.number })}</DialogTitle>
        <DialogDescription>{m.upcoming_reschedule_description()}</DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <div sx={styles.form}>
          <ErrorAlert message={schedule.isError ? getErrorMessage(schedule.error) : null} />
          <Field invalid={attempted && past}>
            <FieldLabel>{m.upload_release()}</FieldLabel>
            <DateTimePicker
              invalid={attempted && past}
              label={m.upload_release()}
              onChange={setDate}
              value={date}
            />
            <FieldMessage error={attempted && past ? m.upload_release_past() : null} />
          </Field>
        </div>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.cancel()}</DialogClose>
        <Button
          disabled={schedule.isPending}
          onClick={() => {
            setAttempted(true)

            if (!past) {
              schedule.mutate(
                { id: chapter.id, publishAt: date.toISOString() },
                { onSuccess: onDone },
              )
            }
          }}
        >
          {m.save()}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Asks before releasing a scheduled chapter right away. */
export function ReleaseNowDialog({
  chapter,
  onClose,
}: {
  chapter: ScheduledChapter | null
  onClose: () => void
}) {
  const release = useScheduleChapter()

  return (
    <ConfirmDialog
      confirmation={
        chapter === null
          ? null
          : {
              title: m.upcoming_release_now_title({ number: chapter.number }),
              description: m.upcoming_release_now_description(),
              confirmLabel: m.upcoming_release_now(),
              run: () => release.mutateAsync({ id: chapter.id, publishAt: null }),
            }
      }
      error={release.isError ? getErrorMessage(release.error) : null}
      onClose={() => {
        onClose()
        release.reset()
      }}
      pending={release.isPending}
    />
  )
}

/** Picks a new release time for a scheduled chapter. */
export function RescheduleDialog({
  chapter,
  onClose,
}: {
  chapter: ScheduledChapter | null
  onClose: () => void
}) {
  // The form stays on screen until the popup has faded out: dropping it as soon as `chapter`
  // turns null would collapse the dialog mid-exit. It unmounts once the exit ends, so the next
  // opening starts from a fresh form.
  const [shown, releaseShown] = useHeldValue(chapter)

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          releaseShown()
        }
      }}
      open={chapter !== null}
    >
      <DialogPopup>
        {shown === null ? null : <RescheduleForm chapter={shown} onDone={onClose} />}
      </DialogPopup>
    </Dialog>
  )
}

export function ScheduleActions({ chapter }: { chapter: ScheduledChapter }) {
  const [dialog, setDialog] = useState<"release" | "reschedule" | null>(null)
  const close = () => {
    setDialog(null)
  }

  return (
    <>
      <Button
        onClick={() => {
          setDialog("release")
        }}
        size="sm"
        variant="ghost"
      >
        {m.upcoming_release_now()}
      </Button>
      <Button
        onClick={() => {
          setDialog("reschedule")
        }}
        size="sm"
        variant="ghost"
      >
        {m.upcoming_reschedule()}
      </Button>
      <ReleaseNowDialog chapter={dialog === "release" ? chapter : null} onClose={close} />
      <RescheduleDialog chapter={dialog === "reschedule" ? chapter : null} onClose={close} />
    </>
  )
}
