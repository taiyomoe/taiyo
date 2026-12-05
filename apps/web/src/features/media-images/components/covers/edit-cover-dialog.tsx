import * as stylex from "@stylexjs/stylex"
import {
  type ContentRating,
  isMediaLanguage,
  type MediaLanguage,
  MEDIA_LANGUAGES,
} from "@taiyomoe/db/constants"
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
import { Input } from "@taiyomoe/ui/components/ui/input"
import { useState } from "react"
import type { MediaCover } from "@/features/media/lib/media-images"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { LanguagePicker } from "@/components/fields/language-picker"
import { useUpdateCover } from "@/features/media-images/api/media-images"
import { ContentRatingSelect } from "@/features/media-images/components/shared/content-rating-select"
import { parseVolumeInput } from "@/features/media-images/lib/staged-cover"
import { useHeldValue } from "@/hooks/use-held-value"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

type EditableCover = Pick<MediaCover, "id" | "volume" | "language" | "contentRating">

const styles = stylex.create({
  // The popup lays out its header, panel and footer as direct children; the
  // form must not add a box between them.
  form: {
    display: "contents",
  },
  fields: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
  },
})

export function EditCoverDialog({
  mediaId,
  cover,
  onClose,
}: {
  mediaId: string
  cover: EditableCover | null
  onClose: () => void
}) {
  // The form stays on screen until the popup has faded out: dropping it as soon as `cover`
  // turns null would collapse the dialog mid-exit. It unmounts once the exit ends, so the next
  // opening starts from a fresh form.
  const [shown, releaseShown] = useHeldValue(cover)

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
      open={cover !== null}
    >
      <DialogPopup>
        {shown === null ? null : (
          <EditCoverForm key={shown.id} cover={shown} mediaId={mediaId} onDone={onClose} />
        )}
      </DialogPopup>
    </Dialog>
  )
}

function EditCoverForm({
  mediaId,
  cover,
  onDone,
}: {
  mediaId: string
  cover: EditableCover
  onDone: () => void
}) {
  const update = useUpdateCover(mediaId)
  const [volume, setVolume] = useState(cover.volume ?? "")
  const [language, setLanguage] = useState<MediaLanguage | null>(
    isMediaLanguage(cover.language) ? cover.language : null,
  )
  const [contentRating, setContentRating] = useState<ContentRating>(cover.contentRating)
  const parsedVolume = parseVolumeInput(volume)

  return (
    <form
      noValidate
      sx={styles.form}
      onSubmit={(event) => {
        event.preventDefault()

        if (parsedVolume === undefined) {
          return
        }

        update.mutate(
          {
            id: cover.id,
            patch: {
              volume: parsedVolume,
              contentRating,
              ...(language === null ? {} : { language }),
            },
          },
          { onSuccess: onDone },
        )
      }}
    >
      <DialogHeader>
        <DialogTitle>{m.media_covers_edit_title()}</DialogTitle>
        <DialogDescription>{m.media_covers_edit_description()}</DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <div sx={styles.fields}>
          <ErrorAlert message={update.isError ? getErrorMessage(update.error) : null} />
          <Field invalid={parsedVolume === undefined}>
            <FieldLabel>{m.media_images_volume()}</FieldLabel>
            <Input
              inputMode="decimal"
              onChange={(event) => {
                setVolume(event.target.value)
              }}
              placeholder={m.media_images_volume_placeholder()}
              value={volume}
            />
            <FieldMessage
              description={m.media_images_volume_hint()}
              error={parsedVolume === undefined ? m.media_images_volume_invalid() : null}
            />
          </Field>
          <Field>
            <FieldLabel>{m.upload_language()}</FieldLabel>
            <LanguagePicker languages={MEDIA_LANGUAGES} onChange={setLanguage} value={language} />
          </Field>
          <Field>
            <FieldLabel>{m.media_images_content_rating()}</FieldLabel>
            <ContentRatingSelect onChange={setContentRating} value={contentRating} />
          </Field>
        </div>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{m.cancel()}</DialogClose>
        <Button disabled={parsedVolume === undefined} loading={update.isPending} type="submit">
          {m.media_images_save()}
        </Button>
      </DialogFooter>
    </form>
  )
}
