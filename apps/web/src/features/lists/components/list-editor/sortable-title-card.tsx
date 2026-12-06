import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import * as stylex from "@stylexjs/stylex"
import { Close } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { colors, consts, motion, radius, shadows } from "@taiyomoe/ui/styles/tokens.stylex"
import type { EditorTitle } from "@/features/lists/lib/list-editor"
import { ListTitleCardBody, listTitleCardStyles } from "@/features/lists/components/list-title-card"
import { m } from "@/paraglide/messages"

// dnd-kit takes plain values, not StyleX tokens: this mirrors `motion.easeOut`, and the siblings make
// room in 200ms, between `motion.enter` and `motion.enterLarge`.
const SHIFT = { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
// The card lifts off the grid when picked up: it tilts and grows a little, from flat.
const lift = stylex.keyframes({
  from: { transform: "none" },
})
// A long press starts a drag on touch screens: it must not open the cover's image callout. StyleX
// does not accept the property, so it rides the inline style.
const NO_CALLOUT = { WebkitTouchCallout: "none" } as const
const styles = stylex.create({
  card: {
    cursor: { default: "grab", ":active": "grabbing" },
    position: "relative",
    touchAction: "manipulation",
    userSelect: "none",
  },
  source: {
    opacity: 0.35,
  },
  disabled: {
    cursor: "default",
  },
  moving: (transform: string, transition: string) => ({
    transition,
    transform,
  }),
  dragged: {
    borderRadius: radius.lg,
    animationDuration: motion.press,
    animationName: { default: lift, [consts.reducedMotion]: "none" },
    animationTimingFunction: motion.easeOut,
    boxShadow: shadows.overlay,
    cursor: "grabbing",
    transform: "rotate(-2deg) scale(1.03)",
  },
  still: {
    animationName: "none",
  },
  remove: {
    backdropFilter: "blur(8px)",
    backgroundColor: {
      default: `color-mix(in srgb, ${colors.background} 78%, transparent)`,
      ":hover": {
        default: null,
        [consts.hover]: `color-mix(in srgb, ${colors.background} 92%, transparent)`,
      },
    },
    opacity: {
      default: 0,
      ":focus-visible": 1,
      ":is(:focus-visible > * > *)": 1,
      [consts.hover]: { default: null, ":is(:hover > * > *)": 1 },
      [consts.pointerCoarse]: 1,
    },
    position: "absolute",
    transitionDuration: motion.hover,
    transitionProperty: "opacity, background-color",
    transitionTimingFunction: "ease",
    zIndex: 1,
    right: "0.375rem",
    top: "0.375rem",
  },
})

export function DraggedTitleCard({
  title,
  position,
  animate,
}: {
  title: EditorTitle
  position: number
  animate: boolean
}) {
  return (
    <div aria-hidden sx={[listTitleCardStyles.card, styles.dragged, !animate && styles.still]}>
      <ListTitleCardBody eager position={position} title={title} />
    </div>
  )
}

export function SortableTitleCard({
  title,
  position,
  disabled,
  animate,
  onRemove,
}: {
  title: EditorTitle
  position: number
  disabled: boolean
  animate: boolean
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: title.mediaId,
    disabled,
    transition: animate ? SHIFT : null,
  })
  const label = title.title ?? m.media_untitled()
  const card = stylex.props(
    listTitleCardStyles.card,
    styles.card,
    isDragging && styles.source,
    disabled && styles.disabled,
    transform === null
      ? null
      : styles.moving(CSS.Translate.toString(transform) ?? "none", transition ?? "none"),
  )

  return (
    <li
      ref={setNodeRef}
      className={card.className}
      style={{ ...card.style, ...NO_CALLOUT }}
      {...attributes}
      {...listeners}
      aria-label={m.list_editor_item_label({ position, title: label })}
    >
      <ListTitleCardBody
        overlay={
          <Button
            aria-label={m.list_editor_remove_title({ title: label })}
            disabled={disabled}
            onClick={onRemove}
            onKeyDown={(event) => {
              event.stopPropagation()
            }}
            onPointerDown={(event) => {
              event.stopPropagation()
            }}
            size="icon-xs"
            sx={styles.remove}
            type="button"
            variant="ghost"
          >
            <Close />
          </Button>
        }
        position={position}
        title={title}
      />
    </li>
  )
}
