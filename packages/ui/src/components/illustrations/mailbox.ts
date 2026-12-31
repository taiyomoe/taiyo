import { type Illustration, box, cylinder, disc, scene, illustration } from "./iso"

export const MailboxIllustration: Illustration = illustration(() => {
  const [w, d, h, z] = [30, 56, 26, 48]

  return scene([
    box({ at: [w / 2 - 4, d / 2 - 4, 0], size: [8, 8, z] }),
    cylinder({
      base: [w / 2, 0, z + h],
      radius: w / 2,
      length: d,
      axis: "y",
      side: "mid",
      cap: "light",
    }),
    box({ at: [0, 0, z], size: [w, d, h], tones: { top: false, front: "light" } }),
    disc([w / 2, d, z + h - 4], 2.5, "y", "deep"),
    box({
      at: [w, 14, z + 14],
      size: [3, 30, 5],
      tones: { top: "accent", right: "accentDark", front: "accentDark" },
    }),
    box({
      at: [w, 40, z + 4],
      size: [3, 4, 15],
      tones: { top: "accent", right: "accentDark", front: "accentDark" },
    }),
  ])
})
