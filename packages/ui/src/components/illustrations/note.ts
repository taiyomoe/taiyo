import { type Rotation, type Illustration, box, line, scene, illustration } from "./iso"

export const NoteIllustration: Illustration = illustration(() => {
  const pencil: Rotation = { axis: "z", degrees: -32, pivot: [40, 66, 2] }

  return scene([
    box({ at: [0, 0, 0], size: [74, 96, 2] }),
    ...[16, 28, 40, 52, 64].map((y, index) =>
      line([
        [10, y, 2],
        [index === 4 ? 40 : 64, y, 2],
      ]),
    ),
    box({
      at: [4, 62, 2],
      size: [70, 8, 8],
      tones: { top: "accent", front: "accentDark", right: "accentDark" },
      rotation: pencil,
    }),
    box({
      at: [74, 62, 2],
      size: [10, 8, 8],
      tones: { top: "light", front: "mid", right: "mid" },
      rotation: pencil,
    }),
    box({
      at: [-6, 62, 2],
      size: [10, 8, 8],
      tones: { top: "deep", front: "dark", right: "dark" },
      rotation: pencil,
    }),
  ])
})
