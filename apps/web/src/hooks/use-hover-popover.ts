import { type PointerEvent, useEffect, useRef, useState } from "react"

const OPEN_DELAY = 250
const CLOSE_DELAY = 150
// How long after one hover popover closes the next still counts as part of the same sweep.
const WARM_MS = 400
// Shared by every hover popover on the page, like a group of tooltips: the delay keeps a pointer
// passing by from opening one, but once one is open, the next one the pointer reaches opens at
// once and without its entrance, so reading along a row of timestamps does not stall on each.
let openCount = 0
let warmUntil = 0
const isWarm = () => openCount > 0 || Date.now() < warmUntil

export function useHoverPopover() {
  const [open, setOpenState] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [instant, setInstant] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pending = useRef<boolean | null>(null)
  const counted = useRef(false)
  const setOpen = (next: boolean) => {
    if (next !== counted.current) {
      counted.current = next
      openCount += next ? 1 : -1

      if (!next) {
        warmUntil = Date.now() + WARM_MS
      }
    }

    setOpenState(next)
  }
  const cancel = () => {
    clearTimeout(timer.current)
    pending.current = null
  }
  const schedule = (next: boolean, delay: number) => {
    cancel()
    pending.current = next
    timer.current = setTimeout(() => {
      pending.current = null
      setOpen(next)
      setHovered(next)
    }, delay)
  }
  const isMouse = (event: PointerEvent) => event.pointerType === "mouse"

  useEffect(
    () => () => {
      clearTimeout(timer.current)

      if (counted.current) {
        counted.current = false
        openCount -= 1
      }
    },
    [],
  )

  return {
    open,
    onOpenChange: (next: boolean, { reason }: { reason: string }) => {
      cancel()

      if (!next && hovered && reason === "trigger-press") {
        setHovered(false)

        return
      }

      // Opened by a press or the keyboard: the entrance shows where it came from.
      setInstant(false)
      setOpen(next)
      setHovered(false)
    },
    triggerProps: {
      onPointerMove: (event: PointerEvent) => {
        if (isMouse(event) && !open && pending.current !== true) {
          const warm = isWarm()

          setInstant(warm)
          schedule(true, warm ? 0 : OPEN_DELAY)
        }
      },
      onPointerLeave: (event: PointerEvent) => {
        if (isMouse(event) && (hovered || !open)) {
          schedule(false, CLOSE_DELAY)
        }
      },
    },
    popupProps: {
      onPointerEnter: cancel,
      onPointerLeave: (event: PointerEvent) => {
        if (isMouse(event) && hovered) {
          schedule(false, CLOSE_DELAY)
        }
      },
      ...(instant ? { style: { transitionDuration: "0s" } } : {}),
    },
  }
}
