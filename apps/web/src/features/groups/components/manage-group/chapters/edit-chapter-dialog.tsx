import type { Permissions } from "@taiyomoe/permissions"
import * as stylex from "@stylexjs/stylex"
import { Dialog, DialogPopup } from "@taiyomoe/ui/components/ui/dialog"
import {
  EditChapterForm,
  type EditableChapter,
} from "@/features/groups/components/manage-group/chapters/edit-chapter-form"
import { useHeldValue } from "@/hooks/use-held-value"

const styles = stylex.create({
  popup: {
    maxWidth: "52rem",
  },
})

export function EditChapterDialog({
  chapter,
  can,
  onClose,
}: {
  chapter: EditableChapter | null
  can: Permissions
  onClose: () => void
}) {
  // The form stays in the popup while it fades out after closing, instead of leaving it empty.
  const [shown] = useHeldValue(chapter)

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open={chapter !== null}
    >
      <DialogPopup sx={styles.popup}>
        {shown === null ? null : <EditChapterForm can={can} chapter={shown} onDone={onClose} />}
      </DialogPopup>
    </Dialog>
  )
}
