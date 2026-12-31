import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import * as stylex from "@stylexjs/stylex"
import { Close } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { focus } from "@taiyomoe/ui/styles/recipes"
import { colors, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import { usePrefersReducedMotion } from "@/features/home/hooks/use-prefers-reduced-motion"
import { m } from "@/paraglide/messages"

export type GridPage = { key: string; url: string | null }

const styles = stylex.create({
  page: {
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderStyle: "solid",
    borderWidth: 1,
    overflow: "hidden",
    backgroundColor: colors.card,
    cursor: "grab",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    // The whole page is the handle and a touch drag starts on a long press, so a quick swipe
    // still scrolls and a double tap does not zoom. The long press does not open the image
    // callout either: dnd-kit gives the page `role="button"`, which the reset already opts out.
    touchAction: "manipulation",
    userSelect: "none",
  },
  pageSource: {
    opacity: 0.4,
  },
  pageDragged: {
    borderColor: colors.ring,
    boxShadow: shadows.overlay,
    cursor: "grabbing",
  },
  pageDisabled: {
    cursor: "default",
  },
  moving: (transform: string, transition: string) => ({
    transition,
    transform,
  }),
  thumb: {
    aspectRatio: "3 / 4",
    backgroundColor: colors.muted,
    display: "block",
    objectFit: "cover",
    width: "100%",
  },
  meta: {
    padding: "0.375rem",
    gap: "0.125rem",
    alignItems: "center",
    display: "flex",
    paddingInlineStart: "0.625rem",
  },
  index: {
    color: colors.mutedForeground,
    flexGrow: 1,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
  },
  placeholder: {
    aspectRatio: "3 / 4",
    backgroundColor: colors.muted,
    display: "block",
    width: "100%",
  },
})

function PageThumb({ url, eager = false }: { url: string | null; eager?: boolean }) {
  return url === null ? (
    <span sx={styles.placeholder} />
  ) : (
    <img alt="" draggable={false} loading={eager ? "eager" : "lazy"} src={url} sx={styles.thumb} />
  )
}

export function DraggedPage({
  page,
  index,
  removable,
}: {
  page: GridPage
  index: number
  removable: boolean
}) {
  return (
    <div aria-hidden sx={[styles.page, styles.pageDragged]}>
      <PageThumb eager url={page.url} />
      <div sx={styles.meta}>
        <span sx={styles.index}>{index + 1}</span>
        {removable ? (
          <Button size="icon-xs" tabIndex={-1} type="button" variant="ghost">
            <Close />
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export function SortablePage({
  page,
  index,
  disabled,
  onRemove,
}: {
  page: GridPage
  index: number
  disabled: boolean
  onRemove: (() => void) | undefined
}) {
  const reducedMotion = usePrefersReducedMotion()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: page.key,
    disabled,
    // The pages making way slide on the strong ease-out (`motion.easeOut`, which a JS option
    // cannot read) instead of dnd-kit's 250ms `ease`; with reduced motion they move in one step.
    transition: reducedMotion ? null : { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  })

  return (
    <li
      aria-label={m.upload_page_label({ index: index + 1 })}
      ref={setNodeRef}
      sx={[
        styles.page,
        focus.control,
        isDragging && styles.pageSource,
        disabled && styles.pageDisabled,
        transform === null
          ? null
          : styles.moving(CSS.Transform.toString(transform) ?? "none", transition ?? "none"),
      ]}
      {...attributes}
      {...listeners}
    >
      <PageThumb url={page.url} />
      <div sx={styles.meta}>
        <span sx={styles.index}>{index + 1}</span>
        {onRemove === undefined ? null : (
          <Button
            aria-label={m.upload_page_remove()}
            disabled={disabled}
            onClick={onRemove}
            onKeyDown={(event) => {
              event.stopPropagation()
            }}
            onPointerDown={(event) => {
              event.stopPropagation()
            }}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Close />
          </Button>
        )}
      </div>
    </li>
  )
}
