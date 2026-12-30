const MAX_PIXEL_RATIO = 2

/**
 * Draws on `water` the reflection of the sun standing above it in `sky`. Call the returned function
 * with the sun's canvas each time it is drawn. The mirrored rows sway in waves that are tight at
 * the horizon and open up towards the viewer.
 */
export const createWaterReflection = ({
  water,
  sky,
}: {
  water: HTMLCanvasElement
  sky: HTMLElement
}) => {
  const mirror = document.createElement("canvas")
  const mirrorContext = mirror.getContext("2d")
  const context = water.getContext("2d")

  return (sun: HTMLCanvasElement) => {
    if (context === null || mirrorContext === null) {
      return
    }

    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
    const skyBox = sky.getBoundingClientRect()
    const sunBox = sun.getBoundingClientRect()
    const width = Math.round(water.clientWidth * ratio)
    const height = Math.round(water.clientHeight * ratio)
    const skyHeight = Math.round(skyBox.height * ratio)

    if (width === 0 || height === 0 || skyHeight === 0) {
      return
    }

    // Setting a canvas's size also clears it, so only when it changed.
    if (water.width !== width || water.height !== height || mirror.height !== skyHeight) {
      water.width = width
      water.height = height
      mirror.width = width
      mirror.height = skyHeight
    }

    const left = (sunBox.left - skyBox.left) * ratio
    const top = (sunBox.top - skyBox.top) * ratio
    const centerX = left + (sunBox.width * ratio) / 2
    const centerY = top + (sunBox.height * ratio) / 2
    // The same fade the sun's box gets from its CSS mask, which a copy of the canvas leaves out.
    const fade = mirrorContext.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      (sunBox.width * ratio) / 2,
    )

    fade.addColorStop(0.4, "black")
    fade.addColorStop(0.92, "transparent")

    mirrorContext.globalCompositeOperation = "source-over"
    mirrorContext.clearRect(0, 0, width, skyHeight)
    mirrorContext.drawImage(sun, left, top, sunBox.width * ratio, sunBox.height * ratio)
    mirrorContext.globalCompositeOperation = "destination-in"
    mirrorContext.fillStyle = fade
    mirrorContext.fillRect(0, 0, width, skyHeight)

    const time = performance.now() / 1000
    const step = Math.max(1, Math.round(ratio))

    context.clearRect(0, 0, width, height)

    for (let row = 0; row < height; row += step) {
      const depth = row / height
      const y = row / ratio
      const wave = Math.log1p(y * 0.16) * 9
      const ripple = Math.sin(wave * 1.7 - time * 1.9) + Math.sin(wave * 2.9 - time * 2.7 + 1)
      const source = skyHeight - 1 - (y * 0.95 + ripple * 2.2 * depth) * ratio
      const sway =
        Math.sin(wave * 2.3 - time * 1.7) * (0.6 + depth * 9) +
        Math.sin(wave * 4.1 - time * 2.6 + 2) * (0.4 + depth * 5) +
        Math.sin(wave * 0.8 + time * 0.9) * depth * 5
      const glint =
        0.8 +
        0.13 * Math.sin(wave * 3.3 - time * 2.2) +
        0.07 * Math.sin(wave * 7.9 - time * 3.7 + 1.3)

      context.globalAlpha = (1 - depth) ** 1.15 * glint
      context.drawImage(
        mirror,
        0,
        Math.min(Math.max(source, 0), skyHeight - step),
        width,
        step,
        sway * ratio,
        row,
        width,
        step,
      )
    }
  }
}
