import {
  type Rotation,
  type Vec,
  type Illustration,
  box,
  cylinder,
  disc,
  line,
  panel,
  scene,
  illustration,
} from "./iso"

export const SearchIllustration: Illustration = illustration(() => {
  const center: Vec = [58, 66, 4]
  const angle: Rotation = { axis: "z", degrees: 45, pivot: center }

  return scene([
    box({ at: [0, 0, 0], size: [92, 124, 4] }),
    ...[22, 40, 58, 76, 94].map((y, index) =>
      panel([12, y, 4], "x", "y", index === 0 ? 46 : 64, 7, "well"),
    ),
    box({
      at: [center[0] + 24, center[1] - 4, 4],
      size: [44, 8, 6],
      tones: { top: "accent", front: "accentDark", right: "accentDark" },
      rotation: angle,
    }),
    cylinder({ base: center, radius: 28, length: 6, side: "dark", cap: "mid" }),
    disc([center[0], center[1], 10], 21, "z", "light"),
    line([
      [center[0] - 12, center[1] - 4, 10],
      [center[0] - 4, center[1] - 12, 10],
    ]),
  ])
})
