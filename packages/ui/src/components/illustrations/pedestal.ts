import { type Illustration, box, dashed, panel, scene, illustration } from "./iso"

export const PedestalIllustration: Illustration = illustration(() =>
  scene([
    box({ at: [-5, -5, 0], size: [74, 74, 6] }),
    box({ at: [0, 0, 6], size: [64, 64, 52] }),
    box({ at: [-5, -5, 58], size: [74, 74, 6] }),
    dashed([12, 12, 64], [52, 12, 64], 5),
    dashed([52, 12, 64], [52, 52, 64], 5),
    dashed([52, 52, 64], [12, 52, 64], 5),
    dashed([12, 52, 64], [12, 12, 64], 5),
    panel([24, 64, 26], "x", "z", 16, 10, "accent"),
  ]),
)
