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
import type { UploadRow } from "@/features/uploads/lib/chapter-batch/upload-rows"
import { PagesPreview } from "@/features/uploads/components/upload/pages-preview"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  popup: {
    maxWidth: "60rem",
  },
})

export function PagesDialog({
  row,
  onClose,
  onRowChange,
}: {
  row: UploadRow | undefined
  onClose: () => void
  onRowChange: (key: string, patch: Partial<UploadRow>) => void
}) {
  // The pages stay on screen until the popup has faded out: dropping them as soon as `row` turns
  // undefined would collapse the dialog mid-exit. They unmount once the exit ends.
  const [shownRow, releaseShownRow] = useHeldValue(row)
  const hasPages = row?.source !== undefined && row.source !== null
  const chapter =
    shownRow?.source === undefined || shownRow.source === null
      ? null
      : {
          key: shownRow.key,
          number: shownRow.number,
          source: shownRow.source,
          pageKeys: shownRow.pageKeys,
        }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          releaseShownRow()
        }
      }}
      open={hasPages}
    >
      <DialogPopup sx={styles.popup}>
        {chapter === null ? null : (
          <>
            <DialogHeader>
              <DialogTitle>{m.upload_pages_button({ number: chapter.number || "?" })}</DialogTitle>
              <DialogDescription>{m.upload_pages_dialog_description()}</DialogDescription>
            </DialogHeader>
            <DialogPanel>
              <PagesPreview
                onChange={(pageKeys) => {
                  onRowChange(chapter.key, { pageKeys })
                }}
                pageKeys={chapter.pageKeys}
                source={chapter.source}
              />
            </DialogPanel>
            <DialogFooter>
              <DialogClose render={<Button />}>{m.upload_done()}</DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogPopup>
    </Dialog>
  )
}
