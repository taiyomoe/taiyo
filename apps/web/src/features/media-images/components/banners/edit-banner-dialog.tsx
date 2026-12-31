import type { ContentRating } from "@taiyomoe/db/constants"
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
import { useState } from "react"
import type { MediaBanner } from "@/features/media/lib/media-images"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { useUpdateBanner } from "@/features/media-images/api/media-images"
import { ContentRatingSelect } from "@/features/media-images/components/shared/content-rating-select"
import { useHeldValue } from "@/hooks/use-held-value"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

type EditableBanner = Pick<MediaBanner, "id" | "contentRating">

const styles = stylex.create({
  // The popup lays out its header, panel and footer as direct children; the
  // form must not add a box between them.
  form: {
    display: "contents",
  },
})

export function EditBannerDialog({
  mediaId,
  banner,
  onClose,
}: {
  mediaId: string
  banner: EditableBanner | null
  onClose: () => void
}) {
  // The form stays on screen until the popup has faded out: dropping it as soon as `banner`
  // turns null would collapse the dialog mid-exit. It unmounts once the exit ends, so the next
  // opening starts from a fresh form.
  const [shown, releaseShown] = useHeldValue(banner)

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
      open={banner !== null}
    >
      <DialogPopup>
        {shown === null ? null : (
          <EditBannerForm key={shown.id} banner={shown} mediaId={mediaId} onDone={onClose} />
        )}
      </DialogPopup>
    </Dialog>
  )
}

function EditBannerForm({
  mediaId,
  banner,
  onDone,
}: {
  mediaId: string
  banner: EditableBanner
  onDone: () => void
}) {
  const update = useUpdateBanner(mediaId)
  const [contentRating, setContentRating] = useState<ContentRating>(banner.contentRating)

  return (
    <form
      noValidate
      sx={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        update.mutate({ id: banner.id, contentRating }, { onSuccess: onDone })
      }}
    >
      <DialogHeader>
        <DialogTitle>{m.media_banners_edit_title()}</DialogTitle>
        <DialogDescription>{m.media_banners_edit_description()}</DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <ErrorAlert message={update.isError ? getErrorMessage(update.error) : null} />
        <Field>
          <FieldLabel>{m.media_images_content_rating()}</FieldLabel>
          <ContentRatingSelect onChange={setContentRating} value={contentRating} />
        </Field>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{m.cancel()}</DialogClose>
        <Button loading={update.isPending} type="submit">
          {m.media_images_save()}
        </Button>
      </DialogFooter>
    </form>
  )
}
