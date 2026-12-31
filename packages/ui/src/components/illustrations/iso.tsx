import type React from "react"
import * as stylex from "@stylexjs/stylex"
import type { Sx } from "../../styles/sx"
import { colors } from "../../styles/tokens.stylex"

export type Vec = readonly [number, number, number]

export type Axis = "x" | "y" | "z"

export type Tone = "light" | "mid" | "dark" | "well" | "deep" | "accent" | "accentDark"

export type Face = "top" | "bottom" | "left" | "right" | "front" | "back"

type Point2 = readonly [number, number]

type Polygon =
  | { tone: Tone | null; points: readonly Vec[] }
  | { tone: Tone | null; screen: readonly Point2[] }

export type Part = readonly Polygon[]

export type Scene = {
  viewBox: string
  width: number
  height: number
  shapes: ReadonlyArray<{ tone: Tone | null; points: string }>
}

export type Rotation = { axis: Axis; degrees: number; pivot: Vec }

const COS = Math.cos(Math.PI / 6)
const AXES: Record<Axis, number> = { x: 0, y: 1, z: 2 }
const PLANES: Record<Axis, readonly [number, number]> = { x: [1, 2], y: [0, 2], z: [0, 1] }
const TURNS: Record<Axis, readonly [number, number]> = { x: [1, 2], y: [2, 0], z: [0, 1] }
const DEFAULT_TONES: Record<Face, Tone> = {
  top: "light",
  bottom: "dark",
  left: "mid",
  right: "dark",
  front: "mid",
  back: "mid",
}
// x runs down-right, y down-left, z up. Only top, right (+x) and front (+y) faces
// can face the viewer, and a scene's parts are painted in order, back to front.
const project = ([x, y, z]: Vec): readonly [number, number] => [(x - y) * COS, (x + y) / 2 - z]
const facesViewer = (normal: Vec) => normal[0] + normal[1] + normal[2] > 1e-6
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (v: Vec, k: number): Vec => [v[0] * k, v[1] * k, v[2] * k]
const along = (from: Vec, to: Vec, t: number): Vec => add(from, scale(add(to, scale(from, -1)), t))

function rotate(point: Vec, rotation: Rotation | undefined, isVector = false): Vec {
  if (rotation === undefined) {
    return point
  }

  const origin = isVector ? ([0, 0, 0] as const) : rotation.pivot
  const radians = (rotation.degrees * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const [u, v] = TURNS[rotation.axis]
  const out = [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]]
  const a = out[u] ?? 0
  const b = out[v] ?? 0

  out[u] = a * cos - b * sin
  out[v] = a * sin + b * cos

  return [(out[0] ?? 0) + origin[0], (out[1] ?? 0) + origin[1], (out[2] ?? 0) + origin[2]]
}

export function box({
  at,
  size,
  tones = {},
  rotation,
}: {
  at: Vec
  size: Vec
  tones?: Partial<Record<Face, Tone | false>>
  rotation?: Rotation
}): Part {
  const [x, y, z] = at
  const [w, d, h] = size
  const corner = (ix: number, iy: number, iz: number): Vec =>
    rotate([x + ix * w, y + iy * d, z + iz * h], rotation)
  const faces: ReadonlyArray<readonly [Face, Vec, readonly Vec[]]> = [
    ["top", [0, 0, 1], [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)]],
    ["bottom", [0, 0, -1], [corner(0, 0, 0), corner(1, 0, 0), corner(1, 1, 0), corner(0, 1, 0)]],
    ["right", [1, 0, 0], [corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1), corner(1, 0, 1)]],
    ["left", [-1, 0, 0], [corner(0, 0, 0), corner(0, 1, 0), corner(0, 1, 1), corner(0, 0, 1)]],
    ["front", [0, 1, 0], [corner(0, 1, 0), corner(1, 1, 0), corner(1, 1, 1), corner(0, 1, 1)]],
    ["back", [0, -1, 0], [corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)]],
  ]

  return faces.flatMap(([name, normal, points]) => {
    const tone = tones[name] ?? DEFAULT_TONES[name]

    return tone === false || !facesViewer(rotate(normal, rotation, true)) ? [] : [{ tone, points }]
  })
}

export function face(
  points: readonly Vec[],
  tone: Tone | null = "light",
  rotation?: Rotation,
): Part {
  return [{ tone, points: points.map((point) => rotate(point, rotation)) }]
}

/** A rectangle starting at `origin`, spanning `width` along `u` and `height` along `v`. */
export function panel(
  origin: Vec,
  u: Axis,
  v: Axis,
  width: number,
  height: number,
  tone: Tone | null = "light",
  rotation?: Rotation,
): Part {
  const step = (axis: Axis, length: number): Vec => {
    const out: [number, number, number] = [0, 0, 0]

    out[AXES[axis]] = length

    return out
  }
  const du = step(u, width)
  const dv = step(v, height)

  return face([origin, add(origin, du), add(add(origin, du), dv), add(origin, dv)], tone, rotation)
}

export function line(points: readonly Vec[], rotation?: Rotation): Part {
  return [{ tone: null, points: points.map((point) => rotate(point, rotation)) }]
}

function circle(center: Vec, radius: number, axis: Axis, segments = 24): Vec[] {
  const [u, v] = PLANES[axis]

  return Array.from({ length: segments }, (_, index) => {
    const angle = (index / segments) * Math.PI * 2
    const out: [number, number, number] = [center[0], center[1], center[2]]

    out[u] = (out[u] ?? 0) + Math.cos(angle) * radius
    out[v] = (out[v] ?? 0) + Math.sin(angle) * radius

    return out
  })
}

export function disc(
  center: Vec,
  radius: number,
  axis: Axis = "z",
  tone: Tone | null = "light",
  rotation?: Rotation,
): Part {
  return face(circle(center, radius, axis), tone, rotation)
}

export function dashed(from: Vec, to: Vec, dashes: number): Part {
  return Array.from({ length: dashes }, (_, index) => {
    const start = index / dashes

    return { tone: null, points: [along(from, to, start), along(from, to, start + 0.55 / dashes)] }
  })
}

function hull(points: readonly Point2[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point2, a: Point2, b: Point2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const build = (list: readonly Point2[]) => {
    const out: Point2[] = []

    for (const point of list) {
      while (out.length >= 2) {
        const last = out.at(-1)
        const before = out.at(-2)

        if (last === undefined || before === undefined || cross(before, last, point) > 0) {
          break
        }

        out.pop()
      }

      out.push(point)
    }

    return out.slice(0, -1)
  }

  return [...build(sorted), ...build([...sorted].reverse())]
}

export function cylinder({
  base,
  radius,
  length,
  axis = "z",
  side = "mid",
  cap = "light",
}: {
  base: Vec
  radius: number
  length: number
  axis?: Axis
  side?: Tone
  cap?: Tone
}): Part {
  const offset: [number, number, number] = [0, 0, 0]

  offset[AXES[axis]] = length

  const end = add(base, offset)
  const outline = hull([...circle(base, radius, axis), ...circle(end, radius, axis)].map(project))

  return [{ tone: side, screen: outline }, ...disc(end, radius, axis, cap)]
}

/** The near half of an upright cylinder's wall, drawn over whatever sits inside it. */
export function cylinderFront({
  base,
  radius,
  length,
  tone = "mid",
}: {
  base: Vec
  radius: number
  length: number
  tone?: Tone
}): Part {
  const arc = (z: number) =>
    Array.from({ length: 19 }, (_, index): Vec => {
      const angle = -Math.PI / 4 + (index / 18) * Math.PI

      return [base[0] + Math.cos(angle) * radius, base[1] + Math.sin(angle) * radius, z]
    })

  return face([...arc(base[2]), ...arc(base[2] + length).reverse()], tone)
}

export function scene(parts: readonly Part[], padding = 2): Scene {
  const flat = parts.flat()
  const projected = flat.map((polygon) => ({
    tone: polygon.tone,
    points: "screen" in polygon ? polygon.screen : polygon.points.map(project),
  }))
  const all = projected.flatMap((polygon) => polygon.points)
  const minX = Math.min(...all.map((point) => point[0]))
  const minY = Math.min(...all.map((point) => point[1]))
  const width = Math.ceil(Math.max(...all.map((point) => point[0])) - minX + padding * 2)
  const height = Math.ceil(Math.max(...all.map((point) => point[1])) - minY + padding * 2)
  const round = (value: number) => Math.round(value * 10) / 10

  return {
    viewBox: `0 0 ${width} ${height}`,
    width,
    height,
    shapes: projected.map((polygon) => ({
      tone: polygon.tone,
      points: polygon.points
        .map(([px, py]) => `${round(px - minX + padding)},${round(py - minY + padding)}`)
        .join(" "),
    })),
  }
}

const tones = stylex.create({
  light: { fill: colors.card, vectorEffect: "non-scaling-stroke" },
  mid: {
    fill: `color-mix(in srgb, ${colors.foreground} 4%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
  dark: {
    fill: `color-mix(in srgb, ${colors.foreground} 10%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
  well: {
    fill: `color-mix(in srgb, ${colors.foreground} 7%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
  deep: {
    fill: `color-mix(in srgb, ${colors.foreground} 14%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
  accent: {
    fill: `color-mix(in srgb, ${colors.primary} 28%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
  accentDark: {
    fill: `color-mix(in srgb, ${colors.primary} 42%, ${colors.card})`,
    vectorEffect: "non-scaling-stroke",
  },
})
const styles = stylex.create({
  root: {
    stroke: `color-mix(in srgb, ${colors.foreground} 62%, ${colors.card})`,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 1,
    height: "auto",
    maxWidth: "100%",
  },
  line: {
    fill: "none",
    vectorEffect: "non-scaling-stroke",
  },
})

type IllustrationProps = Omit<React.ComponentProps<"svg">, "children"> & { sx?: Sx }

export type Illustration = (props: IllustrationProps) => React.ReactElement

function IsoIllustration({
  scene: { viewBox, width, height, shapes },
  sx,
  ...props
}: IllustrationProps & { scene: Scene }): React.ReactElement {
  return (
    <svg
      aria-hidden="true"
      height={height}
      sx={[styles.root, sx]}
      viewBox={viewBox}
      width={width}
      {...props}
    >
      {shapes.map(({ tone, points }, index) =>
        tone === null ? (
          <polyline
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            points={points}
            sx={styles.line}
          />
        ) : (
          <polygon
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            points={points}
            sx={tones[tone]}
          />
        ),
      )}
    </svg>
  )
}

/** Builds the component for one scene; its geometry is computed on first render, then reused. */
export function illustration(draw: () => Scene): Illustration {
  let drawn: Scene | undefined

  return function Illustration(props) {
    drawn ??= draw()

    return <IsoIllustration scene={drawn} {...props} />
  }
}
