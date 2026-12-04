import { type Illustration, box, face, panel, scene, illustration } from "./iso"

export const ParcelIllustration: Illustration = illustration(() => {
  const [w, d, h] = [72, 58, 44]
  const flap = 20

  return scene([
    face(
      [
        [0, 0, h],
        [w, 0, h],
        [w, -flap * 0.7, h + flap * 0.7],
        [0, -flap * 0.7, h + flap * 0.7],
      ],
      "mid",
    ),
    face(
      [
        [0, 0, h],
        [0, d, h],
        [-flap * 0.7, d, h + flap * 0.7],
        [-flap * 0.7, 0, h + flap * 0.7],
      ],
      "mid",
    ),
    panel([0, 0, 0], "x", "z", w, h, "deep"),
    panel([0, 0, 0], "y", "z", d, h, "well"),
    box({ at: [0, 0, 0], size: [w, d, h], tones: { top: false, front: "light" } }),
    panel([10, d, 14], "x", "z", 22, 14, "accent"),
    face(
      [
        [0, d, h],
        [w, d, h],
        [w, d + flap, h - flap * 0.5],
        [0, d + flap, h - flap * 0.5],
      ],
      "light",
    ),
    face(
      [
        [w, 0, h],
        [w, d, h],
        [w + flap, d, h - flap * 0.5],
        [w + flap, 0, h - flap * 0.5],
      ],
      "mid",
    ),
  ])
})
