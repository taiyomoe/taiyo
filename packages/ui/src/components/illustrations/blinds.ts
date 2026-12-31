import { type Illustration, box, line, panel, scene, illustration } from "./iso"

export const BlindsIllustration: Illustration = illustration(() => {
  const [w, h] = [84, 96]

  return scene([
    box({ at: [0, 0, 0], size: [w, 8, h], tones: { front: "light" } }),
    panel([7, 8, 7], "x", "z", w - 14, h - 14, "deep"),
    ...Array.from({ length: 6 }, (_, index) =>
      box({
        at: [7, 9, 10 + index * 13],
        size: [w - 14, 3, 12],
        tones: { front: index % 2 === 0 ? "light" : "mid" },
        rotation: { axis: "x", degrees: -18, pivot: [0, 9, 10 + index * 13] },
      }),
    ),
    line([
      [w - 16, 16, h - 7],
      [w - 16, 16, 26],
    ]),
    box({
      at: [w - 18, 14, 18],
      size: [4, 4, 8],
      tones: { top: "accent", front: "accentDark", right: "accentDark" },
    }),
  ])
})
