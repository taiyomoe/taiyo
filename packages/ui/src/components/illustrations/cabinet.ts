import { type Part, type Illustration, box, panel, scene, illustration } from "./iso"

export const CabinetIllustration: Illustration = illustration(() => {
  const [w, d, h] = [54, 46, 104]
  const drawer = (z: number, label: boolean): Part[] => [
    panel([4, d, z], "x", "z", w - 8, 28, "light"),
    panel([w / 2 - 8, d, z + 18], "x", "z", 16, 4, label ? "accent" : "well"),
  ]

  return scene([
    box({ at: [0, 0, 0], size: [w, d, h], tones: { front: "mid" } }),
    ...drawer(70, true),
    ...drawer(4, false),
    panel([4, d, 37], "x", "z", w - 8, 28, "deep"),
    panel([6, d, 39], "x", "y", w - 12, 32, "well"),
    panel([6, d, 39], "y", "z", 32, 24, "mid"),
    box({ at: [4, d, 37], size: [w - 8, 34, 28], tones: { top: false, front: "light" } }),
    panel([w / 2 - 8, d + 34, 55], "x", "z", 16, 4, "well"),
  ])
})
