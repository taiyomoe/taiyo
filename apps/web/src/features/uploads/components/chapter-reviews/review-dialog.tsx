import * as stylex from "@stylexjs/stylex"
import { Dialog, DialogPopup } from "@taiyomoe/ui/components/ui/dialog"
import type { ChapterSubmission } from "@/features/uploads/api/submissions"
import { ReviewForm } from "@/features/uploads/components/chapter-reviews/review-form"
import { useHeldValue } from "@/hooks/use-held-value"

const styles = stylex.create({
  popup: {
    maxWidth: "56rem",
  },
})

export function ReviewDialog({
  submission,
  onClose,
}: {
  submission: ChapterSubmission | null
  onClose: () => void
}) {
  // The content stays on screen until the popup has faded out: dropping it as soon as `submission`
  // turns null would collapse the dialog mid-exit. It unmounts once the exit ends.
  const [shown, releaseShown] = useHeldValue(submission)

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
      open={submission !== null}
    >
      <DialogPopup sx={styles.popup}>
        {shown === null ? null : <ReviewForm key={shown.id} onDone={onClose} submission={shown} />}
      </DialogPopup>
    </Dialog>
  )
}
