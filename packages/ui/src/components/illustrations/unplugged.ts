import { type Vec, type Illustration, box, cylinder, disc, line, scene, illustration } from "./iso"

export const UnpluggedIllustration: Illustration = illustration(() => {
  const plugY = 44

  return scene([
    box({ at: [84, 0, 34], size: [52, 6, 52], tones: { front: "light" } }),
    disc([110, 6, 60], 16, "y", "well"),
    box({ at: [102, 6, 58], size: [3, 0.5, 6], tones: { front: "deep" } }),
    box({ at: [115, 6, 58], size: [3, 0.5, 6], tones: { front: "deep" } }),
    box({ at: [97, plugY - 14, 51], size: [3, 14, 4] }),
    box({ at: [109, plugY - 14, 51], size: [3, 14, 4] }),
    cylinder({
      base: [105, plugY, 53],
      radius: 12,
      length: 20,
      axis: "y",
      side: "mid",
      cap: "light",
    }),
    disc([105, plugY + 20, 53], 4, "y", "well"),
    line(
      Array.from({ length: 40 }, (_, index): Vec => {
        const t = index / 39

        return [
          105 - 78 * t,
          plugY + 20 + 44 * Math.sin(t * Math.PI * 0.9),
          53 * Math.max(0, 1 - t * 2.2) ** 2,
        ]
      }),
    ),
  ])
})
