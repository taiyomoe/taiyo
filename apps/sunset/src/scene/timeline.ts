/** How long the sun hangs in the sky, then how long it takes to go under, in seconds. */
const HOLD = 1.5
const DESCENT = 26
/** Sun radii between the horizon and the sun's centre, at the start and once it is gone. */
const HIGH = 1.62
const GONE = -1.5
const clamp = (value: number) => Math.min(Math.max(value, 0), 1)
const smoothstep = (from: number, to: number, value: number) => {
  const x = clamp((value - from) / (to - from))

  return x * x * (3 - 2 * x)
}

/** What the sky looks like `seconds` after the page opened. */
export const sunsetAt = (seconds: number) => {
  const progress = clamp((seconds - HOLD) / DESCENT)
  // Leaves slowly, then sinks at an even pace: easing out as well would stall it under the water.
  const eased = progress < 0.3 ? progress ** 2 / 0.51 : (progress - 0.15) / 0.85
  const altitude = HIGH + (GONE - HIGH) * eased
  const sinceGone = seconds - HOLD - DESCENT

  return {
    altitude,
    /** 1 in the golden hour, 0 once the sun is under. */
    day: smoothstep(-1.15, 1.35, altitude),
    /** The night coming up behind the afterglow. */
    night: smoothstep(-6, 26, sinceGone),
    /** The last light on the horizon. It never quite goes out. */
    afterglow: 1 - 0.72 * smoothstep(0, 30, sinceGone),
    /** The green-gold flash as the rim disappears. */
    flash: Math.exp(-(((altitude + 0.98) / 0.075) ** 2)),
    /** The page fades in from black. */
    fade: smoothstep(0, 1.6, seconds),
  }
}
