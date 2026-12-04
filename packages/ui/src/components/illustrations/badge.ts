import {
  type Part,
  type Rotation,
  type Illustration,
  box,
  disc,
  panel,
  scene,
  illustration,
} from "./iso"

export const BadgeIllustration: Illustration = illustration(() => {
  const card = (x: number, y: number, degrees: number, accent: boolean): Part[] => {
    const rotation: Rotation = { axis: "z", degrees, pivot: [x + 28, y + 40, 0] }

    return [
      box({ at: [x, y, 0], size: [56, 80, 3], rotation }),
      panel([x + 20, y + 4, 3], "x", "y", 16, 6, "deep", rotation),
      panel([x + 10, y + 18, 3], "x", "y", 36, 30, "well", rotation),
      disc([x + 28, y + 30, 3], 7, "z", "light", rotation),
      panel([x + 10, y + 56, 3], "x", "y", 36, 5, accent ? "accent" : "well", rotation),
      panel([x + 16, y + 66, 3], "x", "y", 24, 4, "well", rotation),
    ]
  }

  return scene([...card(0, 0, -14, false), ...card(48, 26, 10, true)])
})
