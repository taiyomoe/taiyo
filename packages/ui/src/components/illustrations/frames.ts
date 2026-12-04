import {
  type Rotation,
  type Illustration,
  box,
  disc,
  face,
  panel,
  scene,
  illustration,
} from "./iso"

const frame = (width: number, height: number) => {
  const tilt: Rotation = { axis: "x", degrees: 10, pivot: [0, 8, 0] }
  const inset = 7
  const [left, right, bottom, top] = [inset, width - inset, inset, height - inset]
  const ridge = bottom + (top - bottom) * 0.45

  return scene([
    box({ at: [-6, -2, -4], size: [width + 12, 22, 4] }),
    box({ at: [0, 0, 0], size: [width, 8, height], tones: { front: "light" }, rotation: tilt }),
    panel([left, 8, bottom], "x", "z", right - left, top - bottom, "well", tilt),
    face(
      [
        [left, 8, bottom],
        [left + (right - left) * 0.34, 8, ridge],
        [left + (right - left) * 0.52, 8, bottom + (ridge - bottom) * 0.6],
        [left + (right - left) * 0.7, 8, ridge + 4],
        [right, 8, bottom + (ridge - bottom) * 0.5],
        [right, 8, bottom],
      ],
      "deep",
      tilt,
    ),
    disc(
      [right - (right - left) * 0.22, 8, top - (top - bottom) * 0.24],
      Math.min(width, height) * 0.08,
      "y",
      "accent",
      tilt,
    ),
  ])
}

export const CoverIllustration: Illustration = illustration(() => frame(64, 88))

export const BannerIllustration: Illustration = illustration(() => frame(128, 60))
