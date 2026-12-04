import {
  type Rotation,
  type Vec,
  type Illustration,
  box,
  cylinder,
  cylinderFront,
  scene,
  illustration,
} from "./iso"

export const PencilCupIllustration: Illustration = illustration(() => {
  const base: Vec = [0, 0, 0]
  const lean = (degrees: number, axis: "x" | "y"): Rotation => ({ axis, degrees, pivot: [0, 0, 6] })

  return scene([
    cylinder({ base, radius: 22, length: 42, side: "mid", cap: "deep" }),
    box({
      at: [-10, -6, 6],
      size: [6, 6, 76],
      tones: { top: "accent", right: "dark" },
      rotation: lean(-12, "y"),
    }),
    box({ at: [2, -10, 6], size: [6, 6, 64], tones: { top: "deep" }, rotation: lean(12, "x") }),
    box({ at: [4, 2, 6], size: [12, 2, 58], tones: { front: "light" }, rotation: lean(14, "y") }),
    cylinderFront({ base, radius: 22, length: 42 }),
  ])
})
