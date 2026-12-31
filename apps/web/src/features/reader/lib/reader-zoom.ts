export type Zoom = { scale: number; x: number; y: number }

type Point = { x: number; y: number }

type Size = { width: number; height: number }

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 }

export const TAP_ZOOM = 2.5

const MAX_ZOOM = 5
const MIN_ZOOM = 1.02
// How far a gesture stretches past the limits: the scale by about 15% either way (on the log of
// the scale, so zooming in and out stretch alike), the page by 90px past an edge.
const SCALE_STRETCH = Math.log(1.15)
const PAN_STRETCH = 90
const RESISTANCE = 0.55
/** Resistance past a bound: follows the gesture at first, then levels off at `limit`. */
const rubber = (overshoot: number, limit: number) =>
  Math.sign(overshoot) * limit * (1 - 1 / ((Math.abs(overshoot) * RESISTANCE) / limit + 1))
/** The overshoot that `rubber` draws at `offset`, to pick a stretched page up where it is. */
const unrubber = (offset: number, limit: number) => {
  const ratio = Math.min(Math.abs(offset) / limit, 0.99)

  return (Math.sign(offset) * (1 / (1 - ratio) - 1) * limit) / RESISTANCE
}
/** The `x` (or `y`) that keep a page of `length`, scaled by `scale`, over the stage. */
const panRange = (length: number, scale: number) => {
  const end = length - length * scale

  return { min: Math.min(0, end), max: Math.max(0, end) }
}
const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, value))

/** @internal Exported for its tests. */
export const clampZoom = ({ scale, x, y }: Zoom, { width, height }: Size) => {
  if (scale < MIN_ZOOM) {
    return NO_ZOOM
  }

  const clamped = Math.min(scale, MAX_ZOOM)

  return {
    scale: clamped,
    x: Math.min(0, Math.max(width - width * clamped, x)),
    y: Math.min(0, Math.max(height - height * clamped, y)),
  } satisfies Zoom
}

/** Where a page at `start` lands at `scale` when its point `from` moves to `to`, unclamped. */
export const placeAround = (start: Zoom, from: Point, to: Point, scale: number) => {
  const contentX = (from.x - start.x) / start.scale
  const contentY = (from.y - start.y) / start.scale

  return { scale, x: to.x - contentX * scale, y: to.y - contentY * scale } satisfies Zoom
}

export const zoomAround = (start: Zoom, from: Point, to: Point, scale: number, size: Size) =>
  clampZoom(placeAround(start, from, to, scale), size)

/** The scale a gesture shows for the one it asks for: past 1× or the maximum, it gives less. */
export const stretchScale = (wanted: number) => {
  const log = Math.log(wanted)
  const top = Math.log(MAX_ZOOM)

  if (log > top) {
    return Math.exp(top + rubber(log - top, SCALE_STRETCH))
  }

  return log < 0 ? Math.exp(rubber(log, SCALE_STRETCH)) : wanted
}

/** The scale a gesture asked for to show `shown`: the inverse of `stretchScale`. */
export const unstretchScale = (shown: number) => {
  const log = Math.log(shown)
  const top = Math.log(MAX_ZOOM)

  if (log > top) {
    return Math.exp(top + unrubber(log - top, SCALE_STRETCH))
  }

  return log < 0 ? Math.exp(unrubber(log, SCALE_STRETCH)) : shown
}

/** A page dragged past an edge follows with resistance. */
export const stretchPan = ({ scale, x, y }: Zoom, { width, height }: Size) => {
  const keptX = clamp(x, panRange(width, scale))
  const keptY = clamp(y, panRange(height, scale))

  return {
    scale,
    x: keptX + rubber(x - keptX, PAN_STRETCH),
    y: keptY + rubber(y - keptY, PAN_STRETCH),
  } satisfies Zoom
}

/** Where a gesture dragged the page to show `shown`: the inverse of `stretchPan`. */
export const unstretchPan = ({ scale, x, y }: Zoom, { width, height }: Size) => {
  const keptX = clamp(x, panRange(width, scale))
  const keptY = clamp(y, panRange(height, scale))

  return {
    scale,
    x: keptX + unrubber(x - keptX, PAN_STRETCH),
    y: keptY + unrubber(y - keptY, PAN_STRETCH),
  } satisfies Zoom
}

/**
 * Where a page a gesture left stretched (`shown`) settles: back inside the limits, with a scale
 * past the maximum coming back around the point the gesture zoomed on (`focal`), so that point
 * stays put as the page shrinks.
 */
export const settleZoom = (shown: Zoom, focal: Point, size: Size) => {
  const dragged = unstretchPan(shown, size)

  return shown.scale > MAX_ZOOM
    ? zoomAround(dragged, focal, focal, MAX_ZOOM, size)
    : clampZoom(dragged, size)
}
