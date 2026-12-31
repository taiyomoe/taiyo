import { createProgram } from "@taiyomoe/ui/utils/scene/webgl"
import {
  FINISH_FRAGMENT,
  FULLSCREEN_VERTEX,
  GROW_FRAGMENT,
  SEA_FRAGMENT,
  SHRINK_FRAGMENT,
  SKY_FRAGMENT,
} from "./shaders"
import { sunsetAt } from "./timeline"

/** How far past the screen the sky is drawn, for the water to reflect. */
const SKY_MARGIN = 1.18
const GLOW_LEVELS = 6
const BREATH_SECONDS = 5
const MAX_PIXEL_RATIO = 1.75
const MAX_PIXELS = 3_200_000
/**
 * When most frames take longer than this, in ms, the resolution goes down until they do not. Above
 * 33, because phones saving power cap every page at 30 frames a second.
 */
const SLOW_FRAME = 38
const CHECK_EVERY = 750
const MIN_QUALITY = 0.45

type Uniforms = Record<string, number | [number, number] | WebGLTexture>

const createTarget = (gl: WebGL2RenderingContext, mipmapped: boolean) => {
  const texture = gl.createTexture()
  const framebuffer = gl.createFramebuffer()
  const target = { texture, framebuffer, width: 0, height: 0 }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    mipmapped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  )

  return target
}

type Target = ReturnType<typeof createTarget>

const resizeTarget = (
  gl: WebGL2RenderingContext,
  target: Target,
  width: number,
  height: number,
) => {
  target.width = Math.max(1, Math.round(width))
  target.height = Math.max(1, Math.round(height))
  gl.bindTexture(gl.TEXTURE_2D, target.texture)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA16F,
    target.width,
    target.height,
    0,
    gl.RGBA,
    gl.HALF_FLOAT,
    null,
  )
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0)
}

/** Plays the sun going down over the sea on `canvas`, once, then leaves the night running. */
export const createSunset = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  })

  if (
    gl === null ||
    (gl.getExtension("EXT_color_buffer_float") === null &&
      gl.getExtension("EXT_color_buffer_half_float") === null)
  ) {
    throw new Error("The sunset needs WebGL2 with float render targets")
  }

  const createPass = (fragment: string) => {
    const program = createProgram(gl, FULLSCREEN_VERTEX, fragment)
    const locations = new Map<string, WebGLUniformLocation | null>()
    const locate = (name: string) => {
      const known = locations.get(name)

      if (known !== undefined) {
        return known
      }

      const location = gl.getUniformLocation(program, name)

      locations.set(name, location)

      return location
    }

    return (target: Target | null, uniforms: Uniforms) => {
      let unit = 0

      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null)
      gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height)
      gl.useProgram(program)

      for (const [name, value] of Object.entries(uniforms)) {
        if (typeof value === "number") {
          gl.uniform1f(locate(name), value)
        } else if (value instanceof WebGLTexture) {
          gl.activeTexture(gl.TEXTURE0 + unit)
          gl.bindTexture(gl.TEXTURE_2D, value)
          gl.uniform1i(locate(name), unit)
          unit += 1
        } else {
          gl.uniform2f(locate(name), value[0], value[1])
        }
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  const drawSky = createPass(SKY_FRAGMENT)
  const drawSea = createPass(SEA_FRAGMENT)
  const shrink = createPass(SHRINK_FRAGMENT)
  const grow = createPass(GROW_FRAGMENT)
  const finish = createPass(FINISH_FRAGMENT)
  const sky = createTarget(gl, true)
  const scene = createTarget(gl, false)
  const glow = Array.from({ length: GLOW_LEVELS }, () => createTarget(gl, false))
  let quality = 1
  let layout = { aspect: 1, horizon: 0.42, radius: 0.2, sunSize: 1, skyTop: 1 }
  let sizeKey = ""
  let elapsed = 0
  let last: number | null = null
  const pace = { frames: 0, slow: 0, total: 0 }

  gl.bindVertexArray(gl.createVertexArray())
  gl.disable(gl.DEPTH_TEST)

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    const key = `${clientWidth}:${clientHeight}:${window.devicePixelRatio}:${quality}`

    if (key === sizeKey || clientWidth === 0 || clientHeight === 0) {
      return
    }

    sizeKey = key

    const ratio =
      Math.min(
        window.devicePixelRatio,
        MAX_PIXEL_RATIO,
        Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)),
      ) * quality
    const aspect = clientWidth / clientHeight
    // Tall screens get a little more water, for the reflection to run down.
    const horizon = aspect < 1 ? 0.45 : 0.41
    const radius = Math.min(0.185, aspect * 0.27)

    canvas.width = Math.round(clientWidth * ratio)
    canvas.height = Math.round(clientHeight * ratio)
    layout = {
      aspect,
      horizon,
      radius,
      sunSize: (radius * clientHeight) / 235,
      skyTop: (1 - horizon) * SKY_MARGIN,
    }
    resizeTarget(gl, sky, canvas.width * SKY_MARGIN, canvas.height * layout.skyTop)
    resizeTarget(gl, scene, canvas.width, canvas.height)

    for (const [index, level] of glow.entries()) {
      resizeTarget(gl, level, canvas.width / 2 ** (index + 1), canvas.height / 2 ** (index + 1))
    }
  }
  const draw = () => {
    const { fade, flash, ...light } = sunsetAt(elapsed)
    const time = elapsed + 12
    const common: Uniforms = {
      uBounds: [(layout.aspect / 2) * SKY_MARGIN, layout.skyTop],
      uTime: time,
      uAltitude: light.altitude,
      uRadius: layout.radius,
      uDay: light.day,
      uNight: light.night,
      uAfterglow: light.afterglow,
      uPixel: 1 / canvas.height,
    }

    gl.disable(gl.BLEND)
    drawSky(sky, {
      ...common,
      uBreath: 0.5 - 0.5 * Math.cos((time / BREATH_SECONDS) * Math.PI * 2),
      uSunSize: layout.sunSize,
    })
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, sky.texture)
    gl.generateMipmap(gl.TEXTURE_2D)
    drawSea(scene, {
      ...common,
      uSky: sky.texture,
      uView: [layout.aspect, 1],
      uHorizon: layout.horizon,
      uFlash: flash,
    })

    let source = scene

    for (const [index, level] of glow.entries()) {
      shrink(level, {
        uImage: source.texture,
        uTexel: [1 / source.width, 1 / source.height],
        uFirst: index === 0 ? 1 : 0,
      })
      source = level
    }

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)

    for (const level of glow.slice(0, -1).reverse()) {
      grow(level, { uImage: source.texture, uTexel: [1 / source.width, 1 / source.height] })
      source = level
    }

    gl.disable(gl.BLEND)
    finish(null, { uImage: scene.texture, uGlow: source.texture, uFade: fade, uTime: time })
  }
  // A phone that cannot keep up gets fewer pixels instead of fewer frames.
  const keepPace = (delta: number) => {
    pace.frames += 1
    pace.slow += delta > SLOW_FRAME ? 1 : 0
    pace.total += delta

    if (pace.total < CHECK_EVERY || pace.frames < 4) {
      return
    }

    if (pace.slow > pace.frames / 2 && quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality * 0.8)
    }

    Object.assign(pace, { frames: 0, slow: 0, total: 0 })
  }
  const tick = (timestamp: number) => {
    const delta = timestamp - (last ?? timestamp)

    last = timestamp

    // A tab left in the background picks the sunset up where it was.
    elapsed += Math.min(delta, 100) / 1000
    keepPace(delta)
    resize()
    draw()
    requestAnimationFrame(tick)
  }

  // Phones take the GPU back from tabs they leave behind. Everything on it is gone by then.
  canvas.addEventListener("webglcontextrestored", () => {
    window.location.reload()
  })
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault()
  })
  requestAnimationFrame(tick)
}
