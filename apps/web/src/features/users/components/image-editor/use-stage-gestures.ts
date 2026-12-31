import { type RefObject, useEffect } from "react"
import type { Point } from "@/features/users/components/image-editor/crop-math"
import type { ImageEditor } from "@/features/users/components/image-editor/use-image-editor"

/** Pixels per wheel `deltaMode` unit: pixels, lines, pages. */
const WHEEL_UNITS = [1, 16, 400]
// The release velocity is measured over the last stretch of the drag, and a finger that stood
// still for a moment before lifting has none.
const VELOCITY_WINDOW_MS = 100
const VELOCITY_REST_MS = 50

type Sample = { x: number; y: number; time: number }

/** The pointer's velocity at release, in px/s, from its recent positions. */
const releaseVelocity = (samples: Sample[], releasedAt: number) => {
  const last = samples.at(-1)

  if (last === undefined || releasedAt - last.time > VELOCITY_REST_MS) {
    return { x: 0, y: 0 }
  }

  const first = samples.find((sample) => last.time - sample.time <= VELOCITY_WINDOW_MS) ?? last
  const elapsed = last.time - first.time

  return elapsed <= 0
    ? { x: 0, y: 0 }
    : { x: ((last.x - first.x) / elapsed) * 1000, y: ((last.y - first.y) / elapsed) * 1000 }
}
const measurePair = (pointers: Map<number, Point>) => {
  const [first, second] = [...pointers.values()]

  if (first === undefined || second === undefined) {
    return null
  }

  return {
    distance: Math.max(Math.hypot(second.x - first.x, second.y - first.y), 1),
    centre: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
  }
}

/**
 * Pointer, wheel and double-click handling for the stage. Everything goes
 * straight to the editor, which batches DOM writes per animation frame, so no
 * React state changes while a gesture runs.
 */
export const useStageGestures = (editor: ImageEditor, stage: RefObject<HTMLDivElement | null>) => {
  useEffect(() => {
    const element = stage.current

    if (element === null) {
      return undefined
    }

    const pointers = new Map<number, Point>()
    let pinch: ReturnType<typeof measurePair> = null
    // Only a one-finger drag can be flung; a pinch clears the history.
    let samples: Sample[] = []
    const record = (event: PointerEvent) => {
      samples.push({ x: event.clientX, y: event.clientY, time: event.timeStamp })

      if (samples.length > 12) {
        samples = samples.slice(-12)
      }
    }
    // Relative to the stage centre, which is where the frame is centred too.
    const toStage = ({ x, y }: Point) => {
      const rect = element.getBoundingClientRect()

      return { x: x - rect.left - rect.width / 2, y: y - rect.top - rect.height / 2 }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return
      }

      element.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

      if (pointers.size === 1) {
        samples = []
        record(event)
        editor.beginDrag()
      } else {
        samples = []
        pinch = measurePair(pointers)
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId)

      if (previous === undefined) {
        return
      }

      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

      if (pinch === null) {
        record(event)
        editor.dragBy(event.clientX - previous.x, event.clientY - previous.y)

        return
      }

      const next = measurePair(pointers)

      if (next !== null) {
        editor.zoomBy(next.distance / pinch.distance, toStage(next.centre))
        editor.dragBy(next.centre.x - pinch.centre.x, next.centre.y - pinch.centre.y)
        pinch = next
      }
    }
    const onPointerEnd = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) {
        return
      }

      pinch = pointers.size >= 2 ? measurePair(pointers) : null

      if (pointers.size > 0) {
        // The finger left after a pinch starts its own history, so it can't inherit a fling.
        samples = []
      } else {
        editor.endDrag(
          event.type === "pointercancel"
            ? { x: 0, y: 0 }
            : releaseVelocity(samples, event.timeStamp),
        )
        samples = []
      }
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()

      // Trackpad pinches arrive as ctrl+wheel with small deltas.
      const sensitivity = event.ctrlKey ? 0.01 : 0.0015
      const delta = event.deltaY * (WHEEL_UNITS[event.deltaMode] ?? 1)

      editor.zoomBy(Math.exp(-delta * sensitivity), toStage({ x: event.clientX, y: event.clientY }))
    }
    const onDoubleClick = (event: MouseEvent) => {
      editor.toggleFit(toStage({ x: event.clientX, y: event.clientY }))
    }

    element.addEventListener("pointerdown", onPointerDown)
    element.addEventListener("pointermove", onPointerMove)
    element.addEventListener("pointerup", onPointerEnd)
    element.addEventListener("pointercancel", onPointerEnd)
    element.addEventListener("lostpointercapture", onPointerEnd)
    element.addEventListener("wheel", onWheel, { passive: false })
    element.addEventListener("dblclick", onDoubleClick)

    return () => {
      element.removeEventListener("pointerdown", onPointerDown)
      element.removeEventListener("pointermove", onPointerMove)
      element.removeEventListener("pointerup", onPointerEnd)
      element.removeEventListener("pointercancel", onPointerEnd)
      element.removeEventListener("lostpointercapture", onPointerEnd)
      element.removeEventListener("wheel", onWheel)
      element.removeEventListener("dblclick", onDoubleClick)
    }
  }, [editor, stage])
}
