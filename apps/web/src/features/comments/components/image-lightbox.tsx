import * as stylex from "@stylexjs/stylex"
import { ExternalLink } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Dialog, DialogPopup, DialogTitle } from "@taiyomoe/ui/components/ui/dialog"
import { radius } from "@taiyomoe/ui/styles/tokens.stylex"
import type { CommentImage } from "@/features/comments/api/comments"
import { useHeldValue } from "@/hooks/use-held-value"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  popup: {
    padding: "0.75rem",
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    maxWidth: "min(96vw, 80rem)",
    width: "auto",
  },
  title: {
    margin: "-1px",
    padding: 0,
    borderWidth: 0,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    position: "absolute",
    whiteSpace: "nowrap",
    height: 1,
    width: 1,
  },
  image: {
    borderRadius: `calc(${radius.xxl} - 0.75rem - 1px)`,
    display: "block",
    objectFit: "contain",
    height: "auto",
    maxWidth: "100%",
  },
  // The stored size gives the picture its final box before it loads: as wide as it is, but
  // no wider than the popup's content box or what keeps it within 82% of the small viewport's
  // height. Without it the centered popup opens as a sliver around the button and jumps to
  // full size when the image arrives.
  imageSize: (width: string, ratio: string) => ({
    aspectRatio: ratio,
    width,
  }),
})

export function ImageLightbox({
  image,
  onClose,
}: {
  image: CommentImage | null
  onClose: () => void
}) {
  // The picture stays in the popup until it has faded out; dropping it as soon as `image`
  // turns null would collapse the popup mid-exit.
  const [shown, releaseShown] = useHeldValue(image)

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
      open={image !== null}
    >
      <DialogPopup bottomStickOnMobile={false} sx={styles.popup}>
        <DialogTitle sx={styles.title}>{m.comments_image_open()}</DialogTitle>
        {shown?.url === null || shown === null ? null : (
          <>
            <img
              alt=""
              height={shown.height}
              src={shown.url}
              sx={[
                styles.image,
                styles.imageSize(
                  `min(${shown.width}px, calc(96vw - 1.5rem), calc(80rem - 1.5rem), calc(82svh * ${shown.width / shown.height}))`,
                  `${shown.width} / ${shown.height}`,
                ),
              ]}
              width={shown.width}
            />
            <Button
              render={<a href={shown.url} rel="noreferrer" target="_blank" />}
              size="sm"
              variant="ghost"
            >
              {m.comments_image_original()}
              <ExternalLink />
            </Button>
          </>
        )}
      </DialogPopup>
    </Dialog>
  )
}
