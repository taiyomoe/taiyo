import { type Vec, type Illustration, box, face, scene, illustration } from "./iso"

export const TrayIllustration: Illustration = illustration(() => {
  const [w, d] = [96, 74]
  const check = (
    [
      [0, 12],
      [5, 17],
      [12, 10],
      [26, 24],
      [31, 19],
      [12, 0],
    ] as const
  ).map(([x, z]): Vec => [28 + x * 1.4, 40, 6 + z * 1.4])

  return scene([
    box({ at: [0, 0, 0], size: [w, d, 4], tones: { top: "well" } }),
    face(check, "accent"),
    box({ at: [0, 0, 4], size: [w, 4, 16] }),
    box({ at: [0, 4, 4], size: [4, d - 4, 16] }),
    box({ at: [w - 4, 4, 4], size: [4, d - 4, 16] }),
    box({ at: [4, d - 4, 4], size: [w - 8, 4, 8] }),
  ])
})
