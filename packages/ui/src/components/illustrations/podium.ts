import { type Illustration, box, panel, scene, illustration } from "./iso"

export const PodiumIllustration: Illustration = illustration(() =>
  scene([
    box({ at: [0, 0, 0], size: [36, 36, 30], tones: { front: "light" } }),
    box({ at: [36, 0, 0], size: [36, 36, 46], tones: { front: "light" } }),
    box({ at: [72, 0, 0], size: [36, 36, 20], tones: { front: "light" } }),
    panel([49, 36, 20], "x", "z", 10, 12, "accent"),
    panel([13, 36, 11], "x", "z", 10, 9, "well"),
    panel([85, 36, 6], "x", "z", 10, 8, "well"),
  ]),
)
