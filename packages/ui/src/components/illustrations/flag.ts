import { type Illustration, box, cylinder, disc, face, scene, illustration } from "./iso"

export const FlagIllustration: Illustration = illustration(() =>
  scene([
    box({ at: [-12, -12, 0], size: [24, 24, 7] }),
    cylinder({ base: [0, 0, 7], radius: 2.5, length: 96, side: "mid" }),
    disc([0, 0, 105], 4.5, "z", "dark"),
    face(
      [
        [2, 0, 100],
        [30, 0, 97],
        [58, 0, 99],
        [48, 0, 88],
        [58, 0, 75],
        [30, 0, 74],
        [2, 0, 76],
      ],
      "accent",
    ),
  ]),
)
