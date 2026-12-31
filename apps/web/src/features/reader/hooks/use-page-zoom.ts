import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react"
import {
  NO_ZOOM,
  TAP_ZOOM,
  type Zoom,
  placeAround,
  settleZoom,
  stretchPan,
  stretchScale,
  unstretchPan,
  unstretchScale,
  zoomAround,
} from "@/features/reader/lib/reader-zoom"

const DRAG_THRESHOLD = 6
const WHEEL_ZOOM_SPEED = 0.01
// A wheel or trackpad pinch has no end event: it counts as over once it pauses this long.
const WHEEL_SETTLE = 150
// A page stretched past the limits springs back this fast once the gesture lets go, on an
// ease-out: quick, so it doesn't read as the reader disagreeing in slow motion.
const SETTLE_MS = 260

type Point = { x: number; y: number }

type Gesture =
  // `start` is the page as shown when the pinch began, `wanted` the scale it stood for: past the
  // limits the two differ, and the pinch carries on from what the fingers asked for.
  | { kind: "pinch"; start: Zoom; wanted: number; distance: number; midX: number; midY: number }
  | { kind: "pan"; start: Zoom; x: number; y: number }

const easeOut = (progress: number) => 1 - (1 - progress) ** 3
const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress
const isSame = (a: Zoom, b: Zoom) =>
  Math.abs(a.scale - b.scale) < 0.001 && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function usePageZoom({
  stage,
  enabled,
  resetKey,
}: {
  stage: RefObject<HTMLElement | null>
  enabled: boolean
  resetKey: string
}) {
  const content = useRef<HTMLDivElement | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const moved = useRef(false)
  // While a finger, the mouse or the wheel is moving the page, the zoom is written straight to
  // the element on every move and only lands in React state when the gesture ends. A state
  // update per move would render the whole reader at the pointer's rate, which drops frames on
  // the phones that pinch the most.
  const live = useRef<Zoom | null>(null)
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Past the limits, every gesture (a pinch, the wheel, a drag) stretches the page with
  // resistance instead of stopping dead, then springs back once it lets go. `focal` is the point
  // the last zoom was around, which a scale past the maximum shrinks back around.
  const focal = useRef<Point>({ x: 0, y: 0 })
  const settling = useRef(0)
  const [state, setState] = useState({ key: resetKey, zoom: NO_ZOOM })
  const zoom = enabled && state.key === resetKey ? state.zoom : NO_ZOOM
  const zoomed = zoom.scale > 1
  const shown = () => live.current ?? zoom
  const frame = () => {
    const element = content.current

    if (element === null) {
      return null
    }

    const rect = element.getBoundingClientRect()
    const current = shown()

    return {
      left: rect.left - current.x,
      top: rect.top - current.y,
      size: { width: element.offsetWidth, height: element.offsetHeight },
    }
  }
  const stopSettling = () => {
    cancelAnimationFrame(settling.current)
    settling.current = 0
  }
  const apply = (next: Zoom) => {
    stopSettling()
    live.current = null
    clearTimeout(wheelTimer.current)
    setState({ key: resetKey, zoom: next })
  }
  const paint = (next: Zoom) => {
    const element = content.current

    if (element === null) {
      return
    }

    live.current = next
    element.style.transformOrigin = "0 0"
    element.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.scale})`
  }
  // The page as shown, with a drag past an edge taken back out: what a new gesture, or the next
  // wheel event, carries on from.
  const dragged = () => {
    const box = frame()

    return box === null ? shown() : unstretchPan(shown(), box.size)
  }
  const commit = () => {
    const from = live.current
    const box = frame()

    if (from === null || box === null) {
      return
    }

    const to = settleZoom(from, focal.current, box.size)

    if (isSame(from, to) || prefersReducedMotion()) {
      apply(to)

      return
    }

    // Painted frame by frame like the gesture itself, so a finger that lands mid-way picks the
    // page up where it is (`shown`), instead of where it was heading.
    const startedAt = performance.now()
    const step = (now: number) => {
      const progress = Math.min((now - startedAt) / SETTLE_MS, 1)

      if (progress >= 1) {
        apply(to)

        return
      }

      const eased = easeOut(progress)

      paint({
        scale: lerp(from.scale, to.scale, eased),
        x: lerp(from.x, to.x, eased),
        y: lerp(from.y, to.y, eased),
      })
      settling.current = requestAnimationFrame(step)
    }

    stopSettling()
    clearTimeout(wheelTimer.current)
    settling.current = requestAnimationFrame(step)
  }
  const zoomTo = (scale: number, clientX: number, clientY: number) => {
    const box = frame()

    if (box !== null) {
      const point = { x: clientX - box.left, y: clientY - box.top }

      apply(zoomAround(shown(), point, point, scale, box.size))
    }
  }
  const pan = (start: Zoom, dx: number, dy: number) => {
    const box = frame()

    if (box !== null) {
      paint(stretchPan({ scale: start.scale, x: start.x + dx, y: start.y + dy }, box.size))
    }
  }
  const onTouchStart = useEffectEvent((event: TouchEvent) => {
    const [a, b] = [event.touches[0], event.touches[1]]

    if (!enabled || a === undefined) {
      return
    }

    if (b === undefined) {
      gesture.current =
        shown().scale > 1 ? { kind: "pan", start: dragged(), x: a.clientX, y: a.clientY } : null
      moved.current = false
    } else {
      gesture.current = {
        kind: "pinch",
        start: shown(),
        wanted: unstretchScale(shown().scale),
        distance: Math.max(Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), 1),
        midX: (a.clientX + b.clientX) / 2,
        midY: (a.clientY + b.clientY) / 2,
      }
      moved.current = true
    }

    // A finger that catches a page springing back holds it there.
    if (gesture.current !== null) {
      stopSettling()
    }
  })
  const onTouchMove = useEffectEvent((event: TouchEvent) => {
    const current = gesture.current
    const [a, b] = [event.touches[0], event.touches[1]]

    if (current === null || a === undefined) {
      return
    }

    event.preventDefault()

    if (current.kind === "pan") {
      const dx = a.clientX - current.x
      const dy = a.clientY - current.y

      moved.current ||= Math.hypot(dx, dy) > DRAG_THRESHOLD
      pan(current.start, dx, dy)

      return
    }

    const box = frame()

    if (b === undefined || box === null) {
      return
    }

    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    const to = {
      x: (a.clientX + b.clientX) / 2 - box.left,
      y: (a.clientY + b.clientY) / 2 - box.top,
    }

    focal.current = to
    paint(
      stretchPan(
        placeAround(
          current.start,
          { x: current.midX - box.left, y: current.midY - box.top },
          to,
          stretchScale((current.wanted * distance) / current.distance),
        ),
        box.size,
      ),
    )
  })
  const onTouchEnd = useEffectEvent((event: TouchEvent) => {
    const remaining = event.touches[0]

    gesture.current =
      remaining !== undefined && event.touches.length === 1 && shown().scale > 1
        ? { kind: "pan", start: dragged(), x: remaining.clientX, y: remaining.clientY }
        : null

    if (event.touches.length === 0) {
      commit()
    }
  })
  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (!enabled) {
      return
    }

    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()

      const box = frame()

      if (box === null) {
        return
      }

      const point = { x: event.clientX - box.left, y: event.clientY - box.top }
      const wanted = unstretchScale(shown().scale) * Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED)

      stopSettling()
      focal.current = point
      paint(stretchPan(placeAround(dragged(), point, point, stretchScale(wanted)), box.size))
    } else if (shown().scale > 1) {
      event.preventDefault()
      stopSettling()
      pan(dragged(), -event.deltaX, -event.deltaY)
    } else {
      return
    }

    clearTimeout(wheelTimer.current)
    wheelTimer.current = setTimeout(commit, WHEEL_SETTLE)
  })
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return
    }

    moved.current = false
    gesture.current =
      shown().scale > 1
        ? { kind: "pan", start: dragged(), x: event.clientX, y: event.clientY }
        : null

    if (gesture.current !== null) {
      stopSettling()
    }
  })
  const onPointerMove = useEffectEvent((event: PointerEvent) => {
    const current = gesture.current

    if (event.pointerType !== "mouse" || current?.kind !== "pan") {
      return
    }

    const dx = event.clientX - current.x
    const dy = event.clientY - current.y

    moved.current ||= Math.hypot(dx, dy) > DRAG_THRESHOLD
    pan(current.start, dx, dy)
  })
  const onPointerUp = useEffectEvent((event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      gesture.current = null
      commit()
    }
  })

  // Once a gesture's zoom is in state, the style the stage renders from it takes over from the
  // one written during the gesture.
  useLayoutEffect(() => {
    const element = content.current

    if (live.current === null && element !== null) {
      element.style.removeProperty("transform")
      element.style.removeProperty("transform-origin")
    }
  })

  useEffect(
    () => () => {
      clearTimeout(wheelTimer.current)
      cancelAnimationFrame(settling.current)
    },
    [],
  )

  useEffect(() => {
    const element = stage.current

    if (element === null) {
      return undefined
    }

    const options = { passive: false }

    element.addEventListener("touchstart", onTouchStart, options)
    element.addEventListener("touchmove", onTouchMove, options)
    element.addEventListener("touchend", onTouchEnd, options)
    element.addEventListener("touchcancel", onTouchEnd, options)
    element.addEventListener("wheel", onWheel, options)
    element.addEventListener("pointerdown", onPointerDown)
    element.addEventListener("pointermove", onPointerMove)
    element.addEventListener("pointerup", onPointerUp)

    return () => {
      element.removeEventListener("touchstart", onTouchStart)
      element.removeEventListener("touchmove", onTouchMove)
      element.removeEventListener("touchend", onTouchEnd)
      element.removeEventListener("touchcancel", onTouchEnd)
      element.removeEventListener("wheel", onWheel)
      element.removeEventListener("pointerdown", onPointerDown)
      element.removeEventListener("pointermove", onPointerMove)
      element.removeEventListener("pointerup", onPointerUp)
    }
  }, [stage])

  return {
    zoom,
    zoomed,
    content,
    toggleAt: (clientX: number, clientY: number) => {
      if (zoomed) {
        apply(NO_ZOOM)
      } else {
        zoomTo(TAP_ZOOM, clientX, clientY)
      }
    },
    zoomBy: (factor: number) => {
      const rect = stage.current?.getBoundingClientRect()

      if (rect !== undefined) {
        zoomTo(zoom.scale * factor, rect.left + rect.width / 2, rect.top + rect.height / 2)
      }
    },
    reset: () => {
      apply(NO_ZOOM)
    },
    takeDrag: () => {
      const value = moved.current

      moved.current = false

      return value
    },
  }
}

export type PageZoom = ReturnType<typeof usePageZoom>
