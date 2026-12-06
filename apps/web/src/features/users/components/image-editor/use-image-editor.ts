import { useSyncExternalStore } from "react"
import { isShallowEqual } from "remeda"
import {
  type CropTransform,
  type Point,
  type Size,
  clamp,
  clampPan,
  clampTransform,
  getFrameSize,
  getImageCrop,
  getMinScale,
  MAX_ZOOM,
  rotatePoint,
  zoomAround,
} from "@/features/users/components/image-editor/crop-math"

/**
 * The editable state. Rotation is split in whole quarter turns (unbounded, so
 * rotating keeps animating forward) and the straighten angle (−45°..45°).
 */
type Model = {
  panX: number
  panY: number
  scale: number
  quarterTurns: number
  straighten: number
  flipX: boolean
  flipY: boolean
}

/**
 * What is on screen, which differs from the model during animations and
 * rubber-banding. Flips are numbers so they can be interpolated, and the
 * mirror is a screen-space flip around the frame centre used to animate the
 * flip buttons.
 */
type Visual = {
  panX: number
  panY: number
  scale: number
  rotation: number
  flipX: number
  flipY: number
  mirrorX: number
  mirrorY: number
}

/** An eased move from what was on screen (`from`) to the model. */
type Tween = { from: Visual; startedAt: number; duration: number }

export type EditorState = {
  ready: boolean
  zoom: number
  straighten: number
  quarterTurns: number
  flipX: boolean
  flipY: boolean
  dragging: boolean
  showGrid: boolean
  pristine: boolean
  frameWidth: number
  frameHeight: number
}

const ANIMATION_MS = 260
const RUBBER_LIMIT = 90
// The most a pinch or the wheel past the zoom limits stretches the image, as a log of the scale:
// about 15%.
const ZOOM_RUBBER_LIMIT = Math.log(1.15)
// The wheel and a trackpad pinch have no release: the zoom counts as let go once they pause this
// long, and a stretch past the limits springs back then.
const WHEEL_SETTLE_MS = 150
const ZOOM_STEP = 1.25
// A press that wanders less than this is still a click (or half a double-click), so the frame and
// the grid don't flash for it. The image itself follows the pointer from the first pixel.
const DRAG_SLOP = 3
// A release slower than this (px/s) is a finger coming to rest, not a fling.
const FLING_MIN_SPEED = 250
// How much of its speed a flung image keeps per millisecond. Lower than a scroll view's 0.998, so
// the glide settles in about 300ms instead of drifting for over a second.
const FLING_DECELERATION = 0.99
const FLING_MIN_MS = 120
const FLING_MAX_MS = 320

export const STRAIGHTEN_LIMIT = 45

const rotationOf = (model: Model) => model.quarterTurns * 90 + model.straighten
const toTransform = (model: Model) =>
  ({
    panX: model.panX,
    panY: model.panY,
    scale: model.scale,
    rotation: rotationOf(model),
    flipX: model.flipX,
    flipY: model.flipY,
  }) satisfies CropTransform
const toVisual = (model: Model, offset: Point = { x: 0, y: 0 }) =>
  ({
    panX: model.panX + offset.x,
    panY: model.panY + offset.y,
    scale: model.scale,
    rotation: rotationOf(model),
    flipX: model.flipX ? -1 : 1,
    flipY: model.flipY ? -1 : 1,
    mirrorX: 1,
    mirrorY: 1,
  }) satisfies Visual
const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress
const lerpVisual = (from: Visual, to: Visual, progress: number) =>
  ({
    panX: lerp(from.panX, to.panX, progress),
    panY: lerp(from.panY, to.panY, progress),
    scale: lerp(from.scale, to.scale, progress),
    rotation: lerp(from.rotation, to.rotation, progress),
    flipX: lerp(from.flipX, to.flipX, progress),
    flipY: lerp(from.flipY, to.flipY, progress),
    mirrorX: lerp(from.mirrorX, to.mirrorX, progress),
    mirrorY: lerp(from.mirrorY, to.mirrorY, progress),
  }) satisfies Visual
const easeOut = (progress: number) => 1 - (1 - progress) ** 3
/** Resistance past the edge: tracks the finger at first, then levels off. */
const rubber = (distance: number) =>
  Math.sign(distance) * RUBBER_LIMIT * (1 - 1 / ((Math.abs(distance) * 0.55) / RUBBER_LIMIT + 1))
/** The pointer overshoot that `rubber` draws at `offset`, to catch a spring-back where it is. */
const unrubber = (offset: number) => {
  const ratio = Math.min(Math.abs(offset) / RUBBER_LIMIT, 0.99)

  return (Math.sign(offset) * (1 / (1 - ratio) - 1) * RUBBER_LIMIT) / 0.55
}
/** The same resistance for a pinch past the zoom limits, on the log of the scale. */
const rubberZoom = (stretch: number) =>
  Math.sign(stretch) *
  ZOOM_RUBBER_LIMIT *
  (1 - 1 / ((Math.abs(stretch) * 0.55) / ZOOM_RUBBER_LIMIT + 1))
/** The stretch that `rubberZoom` draws at `offset`, to catch a spring-back where it is. */
const unrubberZoom = (offset: number) => {
  const ratio = Math.min(Math.abs(offset) / ZOOM_RUBBER_LIMIT, 0.99)

  return (Math.sign(offset) * (1 / (1 - ratio) - 1) * ZOOM_RUBBER_LIMIT) / 0.55
}
/** How far a fling at `velocity` px/s travels before it stops (Apple's scroll projection). */
const project = (velocity: number) =>
  ((velocity / 1000) * FLING_DECELERATION) / (1 - FLING_DECELERATION)
const isPanOnly = (from: Visual, to: Visual) =>
  Math.abs(from.scale - to.scale) < 1e-6 &&
  Math.abs(from.rotation - to.rotation) < 1e-6 &&
  from.flipX === to.flipX &&
  from.flipY === to.flipY &&
  from.mirrorX === to.mirrorX &&
  from.mirrorY === to.mirrorY
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const getFrameMargin = (viewport: Size) => (viewport.width < 480 ? 16 : 28)
/**
 * The CSS matrix that draws an element of `element` size (the image at
 * `base` px per image px) at `visual`, centred on `centre`, with every length
 * multiplied by `factor` (1 on the stage, smaller in the previews):
 * T(centre) · factor · Mirror · T(pan) · R(θ) · Flip · scale/base · T(−element/2).
 */
const toMatrix = (visual: Visual, element: Size, base: number, centre: Point, factor: number) => {
  const radians = (visual.rotation * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const scaleX = (visual.flipX * visual.scale) / base
  const scaleY = (visual.flipY * visual.scale) / base
  const a = factor * visual.mirrorX * cos * scaleX
  const b = factor * visual.mirrorY * sin * scaleX
  const c = -factor * visual.mirrorX * sin * scaleY
  const d = factor * visual.mirrorY * cos * scaleY
  const e =
    centre.x + factor * visual.mirrorX * visual.panX - (a * element.width + c * element.height) / 2
  const f =
    centre.y + factor * visual.mirrorY * visual.panY - (b * element.width + d * element.height) / 2

  return `matrix(${a}, ${b}, ${c}, ${d}, ${e}, ${f})`
}

/**
 * Owns the editor's geometry outside React: gestures mutate it, it writes the
 * transform straight to the DOM once per animation frame, and it publishes a
 * small snapshot (at most once per frame) for the controls to render.
 */
export function createImageEditor({
  aspect,
  lockRotation,
}: {
  aspect: number
  lockRotation: boolean
}) {
  let image: Size | null = null
  let viewport: Size = { width: 0, height: 0 }
  let frame: Size = { width: 0, height: 0 }
  // Image px → element px. The <img> is laid out at the size that covers the
  // frame unrotated, so the browser never rasterises a huge element.
  let base = 1
  let model: Model = {
    panX: 0,
    panY: 0,
    scale: 1,
    quarterTurns: 0,
    straighten: 0,
    flipX: false,
    flipY: false,
  }
  let drag: { raw: Point; origin: Point; moved: boolean } | null = null
  let overscroll: Point = { x: 0, y: 0 }
  // How far a pinch or the wheel has gone past the zoom limits (a log of the scale), and around
  // which point: the image follows with resistance instead of stopping dead, and springs back on
  // release, or once the wheel pauses.
  let zoomStretch = 0
  let stretchFocal: Point = { x: 0, y: 0 }
  let tween: Tween | null = null
  let wheelSettle: ReturnType<typeof setTimeout> | undefined
  // The wheel's spring-back while it runs, which the next wheel event catches where it is.
  let zoomSpring: Tween | null = null
  let displayed: Visual = toVisual(model)
  let renderRequest = 0
  let notifyRequest = 0
  let showGrid = false
  let imageElement: HTMLImageElement | null = null
  const previews = new Map<HTMLImageElement, Size>()
  const listeners = new Set<() => void>()
  const isReady = () => image !== null && frame.width > 0
  const minScaleAt = (rotation: number) =>
    image === null || frame.width === 0 ? 1 : getMinScale(image, frame, rotation)
  const getFitModel = (quarterTurns = 0) =>
    ({
      panX: 0,
      panY: 0,
      scale: minScaleAt(0),
      quarterTurns,
      straighten: 0,
      flipX: false,
      flipY: false,
    }) satisfies Model
  const clampModel = (next: Model) => {
    if (image === null || frame.width === 0) {
      return next
    }

    const clamped = clampTransform(toTransform(next), image, frame)

    return { ...next, panX: clamped.panX, panY: clamped.panY, scale: clamped.scale }
  }
  const computeState = () => {
    const zoom = Math.round((model.scale / minScaleAt(rotationOf(model))) * 1000) / 1000

    return {
      ready: isReady(),
      zoom,
      straighten: model.straighten,
      quarterTurns: ((model.quarterTurns % 4) + 4) % 4,
      flipX: model.flipX,
      flipY: model.flipY,
      dragging: drag?.moved === true,
      showGrid,
      pristine:
        Math.abs(model.panX) < 0.5 &&
        Math.abs(model.panY) < 0.5 &&
        model.quarterTurns % 4 === 0 &&
        model.straighten === 0 &&
        !model.flipX &&
        !model.flipY &&
        zoom < 1.001,
      frameWidth: frame.width,
      frameHeight: frame.height,
    } satisfies EditorState
  }
  let state: EditorState = computeState()
  const publish = () => {
    notifyRequest = 0

    const next = computeState()

    if (!isShallowEqual(next, state)) {
      state = next

      for (const listener of listeners) {
        listener()
      }
    }
  }
  const notify = () => {
    if (notifyRequest === 0) {
      notifyRequest = requestAnimationFrame(publish)
    }
  }
  const elementSize = () =>
    image === null
      ? { width: 0, height: 0 }
      : { width: image.width * base, height: image.height * base }
  const applyLayout = () => {
    const { width, height } = elementSize()

    for (const element of [imageElement, ...previews.keys()]) {
      if (element !== null) {
        element.style.width = `${width}px`
        element.style.height = `${height}px`
      }
    }
  }
  const write = (visual: Visual) => {
    const element = elementSize()

    if (imageElement !== null) {
      imageElement.style.transform = toMatrix(
        visual,
        element,
        base,
        { x: viewport.width / 2, y: viewport.height / 2 },
        1,
      )
    }

    for (const [preview, size] of previews) {
      preview.style.transform = toMatrix(
        visual,
        element,
        base,
        { x: size.width / 2, y: size.height / 2 },
        size.width / frame.width,
      )
    }
  }
  const render = (now: number) => {
    renderRequest = 0

    if (!isReady()) {
      return
    }

    let target: Visual = toVisual(model, { x: rubber(overscroll.x), y: rubber(overscroll.y) })

    if (zoomStretch !== 0) {
      const scale = target.scale * Math.exp(rubberZoom(zoomStretch))
      const pan = zoomAround({ x: target.panX, y: target.panY }, target.scale, scale, stretchFocal)

      target = { ...target, scale, panX: pan.x, panY: pan.y }
    }

    let visual = target

    if (tween !== null) {
      const progress = (now - tween.startedAt) / tween.duration

      if (progress >= 1) {
        tween = null
      } else {
        visual = lerpVisual(tween.from, target, easeOut(Math.max(progress, 0)))
        renderRequest = requestAnimationFrame(render)
      }
    }

    displayed = visual
    write(visual)
  }
  const schedule = () => {
    if (renderRequest === 0) {
      renderRequest = requestAnimationFrame(render)
    }
  }
  const update = (
    next: Model,
    { animate = false, from = displayed, duration = ANIMATION_MS } = {},
  ) => {
    model = clampModel(next)
    tween =
      animate && !prefersReducedMotion() ? { from, startedAt: performance.now(), duration } : null
    schedule()
    notify()
  }
  /** The wheel paused: a zoom stretched past the limits springs back to them. */
  const settleWheel = () => {
    if (zoomStretch === 0 || drag !== null) {
      return
    }

    const from = displayed

    zoomStretch = 0
    update(model, { animate: true, from })
    zoomSpring = tween
  }
  const zoomTo = (scale: number, focal: Point = { x: 0, y: 0 }, animate = false) => {
    const minScale = minScaleAt(rotationOf(model))
    const nextScale = clamp(scale, minScale, minScale * MAX_ZOOM)
    const pan = zoomAround({ x: model.panX, y: model.panY }, model.scale, nextScale, focal)

    update({ ...model, scale: nextScale, panX: pan.x, panY: pan.y }, { animate })

    if (drag !== null) {
      drag.raw = { x: model.panX, y: model.panY }
      overscroll = { x: 0, y: 0 }
    }
  }
  /** Rotates around the frame centre, keeping the same image point centred and the zoom level. */
  const rotateTo = (quarterTurns: number, straighten: number, animate: boolean) => {
    if (lockRotation || image === null) {
      return
    }

    const before = rotationOf(model)
    const after = quarterTurns * 90 + straighten
    const scale = (model.scale / minScaleAt(before)) * minScaleAt(after)
    const pan = rotatePoint({ x: model.panX, y: model.panY }, after - before)
    const ratio = scale / model.scale

    update(
      { ...model, quarterTurns, straighten, scale, panX: pan.x * ratio, panY: pan.y * ratio },
      { animate },
    )
  }

  return {
    /** Starts over with a decoded image of this natural (EXIF-oriented) size. */
    setImage: (size: Size | null) => {
      image = size
      drag = null
      overscroll = { x: 0, y: 0 }
      zoomStretch = 0
      base = isReady() ? minScaleAt(0) : 1
      model = getFitModel()
      tween = null
      applyLayout()
      schedule()
      notify()
    },
    /** Called on resize: keeps the same crop by scaling everything with the frame. */
    setViewport: (size: Size) => {
      const previous = frame

      viewport = size
      frame = getFrameSize(size, aspect, getFrameMargin(size))

      if (image === null || frame.width === 0) {
        notify()

        return
      }

      base = minScaleAt(0)

      if (previous.width === 0) {
        model = getFitModel()
      } else {
        const ratio = frame.width / previous.width

        model = clampModel({
          ...model,
          panX: model.panX * ratio,
          panY: model.panY * ratio,
          scale: model.scale * ratio,
        })
      }

      tween = null
      applyLayout()
      write(toVisual(model))
      notify()
    },
    attachImage: (element: HTMLImageElement | null) => {
      imageElement = element
      applyLayout()

      if (isReady()) {
        write(displayed)
      }
    },
    registerPreview: (element: HTMLImageElement, size: Size) => {
      previews.set(element, size)
      applyLayout()

      if (isReady()) {
        write(displayed)
      }

      return () => {
        previews.delete(element)
      }
    },
    beginDrag: () => {
      let raw = { x: model.panX, y: model.panY }

      // Catching a glide or a spring-back mid-flight picks the image up where it is on screen,
      // not where it was heading. A rotation, zoom or flip in flight keeps running instead, and
      // the image eases onto the finger as it finishes.
      if (tween !== null && image !== null && isPanOnly(displayed, toVisual(model))) {
        const shown = { x: displayed.panX, y: displayed.panY }
        const clamped = clampPan(
          shown,
          { scale: model.scale, rotation: rotationOf(model) },
          image,
          frame,
        )

        model = { ...model, panX: clamped.x, panY: clamped.y }
        raw = {
          x: clamped.x + unrubber(shown.x - clamped.x),
          y: clamped.y + unrubber(shown.y - clamped.y),
        }
        overscroll = { x: raw.x - clamped.x, y: raw.y - clamped.y }
        tween = null
        schedule()
      } else {
        overscroll = { x: 0, y: 0 }
      }

      zoomStretch = 0
      drag = { raw, origin: raw, moved: false }
      notify()
    },
    /** Pans by a pointer delta; past the edges the image follows with resistance. */
    dragBy: (dx: number, dy: number) => {
      if (drag === null || image === null) {
        return
      }

      drag.raw = { x: drag.raw.x + dx, y: drag.raw.y + dy }

      if (
        !drag.moved &&
        Math.hypot(drag.raw.x - drag.origin.x, drag.raw.y - drag.origin.y) >= DRAG_SLOP
      ) {
        // A click or the first half of a double-click is not a drag yet.
        drag.moved = true
        notify()
      }

      const clamped = clampPan(
        drag.raw,
        { scale: model.scale, rotation: rotationOf(model) },
        image,
        frame,
      )

      model = { ...model, panX: clamped.x, panY: clamped.y }
      overscroll = { x: drag.raw.x - clamped.x, y: drag.raw.y - clamped.y }
      schedule()
    },
    /**
     * Lets go of the image. Past an edge it springs back; flung, it glides on at the speed it
     * left the finger (`velocity`, in px/s) and eases to a stop, never past the edges.
     */
    endDrag: (velocity: Point = { x: 0, y: 0 }) => {
      if (drag === null || image === null) {
        drag = null
        zoomStretch = 0

        return
      }

      const from = displayed
      const springBack = overscroll.x !== 0 || overscroll.y !== 0 || zoomStretch !== 0
      const speed = Math.hypot(velocity.x, velocity.y)

      drag = null
      overscroll = { x: 0, y: 0 }
      zoomStretch = 0

      if (springBack) {
        update(model, { animate: true, from })

        return
      }

      if (speed >= FLING_MIN_SPEED && !prefersReducedMotion()) {
        const landing = clampPan(
          { x: model.panX + project(velocity.x), y: model.panY + project(velocity.y) },
          { scale: model.scale, rotation: rotationOf(model) },
          image,
          frame,
        )
        const distance = Math.hypot(landing.x - model.panX, landing.y - model.panY)

        if (distance >= 1) {
          // The ease-out cubic starts at three times its average speed, so this duration hands
          // the glide over at the finger's own speed, with no seam at the release.
          const duration = clamp((3 * distance * 1000) / speed, FLING_MIN_MS, FLING_MAX_MS)

          update({ ...model, panX: landing.x, panY: landing.y }, { animate: true, from, duration })

          return
        }
      }

      // A rotation or zoom still in flight finishes on its own.
      schedule()
      notify()
    },
    panBy: (dx: number, dy: number) => {
      update({ ...model, panX: model.panX + dx, panY: model.panY + dy })
    },
    zoomBy: (factor: number, focal: Point = { x: 0, y: 0 }) => {
      if (image === null) {
        zoomTo(model.scale * factor, focal)

        return
      }

      // A pinch (a drag is running) stretches past the limits and springs back on release. The
      // wheel stretches alike and springs back once it pauses; a wheel event during that
      // spring-back picks the stretch up where it is on screen.
      if (drag === null) {
        if (zoomSpring !== null && tween === zoomSpring) {
          zoomStretch = unrubberZoom(Math.log(displayed.scale / model.scale))
        }

        zoomSpring = null
        clearTimeout(wheelSettle)
        wheelSettle = setTimeout(settleWheel, WHEEL_SETTLE_MS)
      }

      const minScale = minScaleAt(rotationOf(model))
      const wanted = Math.log(model.scale) + zoomStretch + Math.log(factor)
      const kept = clamp(wanted, Math.log(minScale), Math.log(minScale * MAX_ZOOM))

      zoomTo(Math.exp(kept), focal)
      zoomStretch = wanted - kept
      stretchFocal = focal
      schedule()
    },
    /** `animate` is off for the keyboard: a shortcut pressed again and again must not lag. */
    stepZoom: (direction: 1 | -1, animate = true) => {
      zoomTo(model.scale * ZOOM_STEP ** direction, undefined, animate)
    },
    /** Zoom relative to the smallest scale that covers the frame (1 = fit). */
    setZoom: (zoom: number) => {
      zoomTo(zoom * minScaleAt(rotationOf(model)))
    },
    /** Double-click: fit when zoomed in, otherwise 2× around the pointer. */
    toggleFit: (focal: Point) => {
      const minScale = minScaleAt(rotationOf(model))

      zoomTo(model.scale / minScale > 1.01 ? minScale : minScale * 2, focal, true)
    },
    /** Follows the dial as is; `animate` is for a jump, like the double-click back to 0°. */
    setStraighten: (degrees: number, animate = false) => {
      rotateTo(
        model.quarterTurns,
        Math.round(clamp(degrees, -STRAIGHTEN_LIMIT, STRAIGHTEN_LIMIT) * 10) / 10,
        animate,
      )
    },
    rotate: (direction: 1 | -1, animate = true) => {
      rotateTo(model.quarterTurns + direction, model.straighten, animate)
    },
    /**
     * Mirrors what is on screen around the frame centre. Flipping the image
     * alone would mirror it around its own (rotated) axis and tilt a
     * straightened horizon, so the rotation is negated too.
     */
    flip: (axis: "x" | "y", animate = true) => {
      const next = {
        ...model,
        quarterTurns: 0 - model.quarterTurns,
        straighten: 0 - model.straighten,
        flipX: axis === "x" ? !model.flipX : model.flipX,
        flipY: axis === "y" ? !model.flipY : model.flipY,
        panX: axis === "x" ? 0 - model.panX : model.panX,
        panY: axis === "y" ? 0 - model.panY : model.panY,
      }

      update(next, {
        animate,
        from: {
          ...toVisual(next),
          mirrorX: axis === "x" ? -1 : 1,
          mirrorY: axis === "y" ? -1 : 1,
        },
      })
    },
    reset: (animate = true) => {
      // The nearest whole turn, so resetting after four rotations does not spin back.
      update(getFitModel(Math.round(model.quarterTurns / 4) * 4), { animate })
    },
    toggleGrid: () => {
      showGrid = !showGrid
      notify()
    },
    getCrop: () =>
      image === null || !isReady() ? null : getImageCrop(toTransform(model), image, frame),
    subscribe: (listener: () => void) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getState: () => state,
    /** Cancels pending frames; safe to call more than once (StrictMode). */
    stop: () => {
      cancelAnimationFrame(renderRequest)
      cancelAnimationFrame(notifyRequest)
      clearTimeout(wheelSettle)
      renderRequest = 0
      notifyRequest = 0
      tween = null
    },
  }
}

export type ImageEditor = ReturnType<typeof createImageEditor>

/** Subscribes to one field of the editor snapshot, re-rendering only when it changes. */
export const useEditorValue = <K extends keyof EditorState>(editor: ImageEditor, key: K) =>
  useSyncExternalStore(
    editor.subscribe,
    () => editor.getState()[key],
    () => editor.getState()[key],
  )
