import { type Illustration, box, disc, line, scene, illustration } from "./iso"

export const EnvelopeIllustration: Illustration = illustration(() => {
  const [w, d] = [96, 62]

  return scene([
    box({ at: [10, -30, 1], size: [w - 20, 64, 1.5] }),
    ...[-20, -10].map((y, index) =>
      line([
        [20, y, 2.5],
        [index === 0 ? 70 : 56, y, 2.5],
      ]),
    ),
    disc([w - 26, -18, 2.5], 5, "z", "accent"),
    box({ at: [0, 0, 0], size: [w, d, 4] }),
    line([
      [0, d, 4],
      [w / 2, d * 0.45, 4],
      [w, d, 4],
    ]),
  ])
})
