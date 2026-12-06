import {
  type Announcements,
  closestCenter,
  DndContext,
  type DropAnimation,
  defaultDropAnimationSideEffects,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable"
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import { useHydrated } from "@tanstack/react-router"
import { useId, useState } from "react"
import { createPortal } from "react-dom"
import type { EditorTitle } from "@/features/lists/lib/list-editor"
import {
  DraggedTitleCard,
  SortableTitleCard,
} from "@/features/lists/components/list-editor/sortable-title-card"
import { listTitleCardStyles } from "@/features/lists/components/list-title-card"
import { m } from "@/paraglide/messages"

// dnd-kit takes plain values, not StyleX tokens: these mirror `motion.easeOut` and sit within
// `motion.enterLarge` (240ms), since a card settling into its slot is a large on-screen move.
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"
const DROP_MS = 220
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"
const TILT = "rotate(-2deg) scale(1.03)"
/**
 * The released card glides into its slot and straightens up on the way, while the slot itself stays
 * empty until it lands, so the card is never seen twice.
 */
const DROP_ANIMATION: DropAnimation = {
  duration: DROP_MS,
  easing: EASE_OUT,
  sideEffects: (parameters) => {
    parameters.dragOverlay.node.firstElementChild?.animate(
      [{ transform: TILT }, { transform: "none" }],
      { duration: DROP_MS, easing: EASE_OUT, fill: "forwards" },
    )

    return defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" } } })(parameters)
  },
}
// The overlay follows the pointer as is. For keyboard moves dnd-kit would slide it over 250ms, but a
// card moved with the arrow keys should be where the key put it at once.
const NO_TRANSITION = () => undefined

export function SortableTitleGrid({
  items,
  disabled,
  onChange,
}: {
  items: EditorTitle[]
  disabled: boolean
  onChange: (items: EditorTitle[]) => void
}) {
  const dndId = useId()
  const hydrated = useHydrated()
  const [activeId, setActiveId] = useState<string | null>(null)
  // A drag started from the keyboard, or with reduced motion, moves the cards without animating
  // them: arrow-key moves repeat quickly, and each one must land at once.
  const [animate, setAnimate] = useState(true)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = items.map((item) => item.mediaId)
  const position = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1
  const activeIndex = activeId === null ? -1 : ids.indexOf(activeId)
  const activeItem = items[activeIndex]
  const announcements: Announcements = {
    onDragStart: ({ active }) => m.list_editor_drag_start({ position: position(active.id) }),
    onDragOver: ({ active, over }) =>
      over === null
        ? undefined
        : m.list_editor_drag_over({ from: position(active.id), to: position(over.id) }),
    onDragEnd: ({ active, over }) =>
      over === null
        ? undefined
        : m.list_editor_drag_end({ from: position(active.id), to: position(over.id) }),
    onDragCancel: ({ active }) => m.list_editor_drag_cancel({ position: position(active.id) }),
  }

  return (
    <DndContext
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: m.list_editor_drag_instructions() },
      }}
      collisionDetection={closestCenter}
      id={dndId}
      onDragCancel={() => {
        setActiveId(null)
      }}
      onDragEnd={({ active, over }) => {
        setActiveId(null)

        if (over !== null && active.id !== over.id) {
          onChange(arrayMove(items, position(active.id) - 1, position(over.id) - 1))
        }
      }}
      onDragStart={({ active, activatorEvent }) => {
        setActiveId(String(active.id))
        setAnimate(
          !(activatorEvent instanceof KeyboardEvent) && !window.matchMedia(REDUCED_MOTION).matches,
        )
      }}
      sensors={sensors}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <ol sx={listTitleCardStyles.grid}>
          {items.map((item, index) => (
            <SortableTitleCard
              animate={animate}
              disabled={disabled}
              key={item.mediaId}
              onRemove={() => {
                onChange(items.filter((other) => other.mediaId !== item.mediaId))
              }}
              position={index + 1}
              title={item}
            />
          ))}
        </ol>
      </SortableContext>
      {hydrated
        ? createPortal(
            <DragOverlay dropAnimation={animate ? DROP_ANIMATION : null} transition={NO_TRANSITION}>
              {activeItem === undefined ? null : (
                <DraggedTitleCard animate={animate} position={activeIndex + 1} title={activeItem} />
              )}
            </DragOverlay>,
            document.body,
          )
        : null}
    </DndContext>
  )
}
