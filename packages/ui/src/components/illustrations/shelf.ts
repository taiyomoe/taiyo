import { type Part, type Rotation, type Illustration, box, panel, scene, illustration } from "./iso"

export const ShelfIllustration: Illustration = illustration(() => {
  const [w, d, h, t, back] = [168, 48, 120, 7, 4]
  const mid = h / 2
  const lean = 16
  const bookX = t + Math.sin((lean * Math.PI) / 180) * 40
  const tilt: Rotation = { axis: "y", degrees: -lean, pivot: [bookX, 0, mid + t / 2] }
  const volume = (x: number, y: number, z: number, width: number, depth: number): Part[] => [
    box({ at: [x, y, z], size: [width, depth, 7], tones: { front: "light" } }),
    panel([x + width * 0.14, y + depth, z], "x", "z", width * 0.16, 7, "accent"),
  ]

  return scene([
    panel([t, back, t], "x", "z", w - 2 * t, h - 2 * t, "well"),
    box({ at: [0, 0, 0], size: [t, d, h - t], tones: { right: "deep" } }),
    box({ at: [t, back, 0], size: [w - 2 * t, d - back, t] }),
    ...volume(w - t - 74, back + 5, t, 40, 32),
    ...volume(w - t - 70, back + 7, t + 7, 36, 29),
    box({ at: [t, back, mid - t / 2], size: [w - 2 * t, d - back, t] }),
    box({
      at: [bookX, back + 6, mid + t / 2],
      size: [10, 34, 40],
      tones: { front: "light" },
      rotation: tilt,
    }),
    panel([bookX, back + 40, mid + t / 2 + 27], "x", "z", 10, 6.5, "accent", tilt),
    box({ at: [w - t, 0, 0], size: [t, d, h - t] }),
    box({ at: [0, 0, h - t], size: [w, d, t] }),
  ])
})
