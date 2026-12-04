import { type Illustration, box, line, scene, illustration } from "./iso"

export const ClipboardIllustration: Illustration = illustration(() => {
  const rows = [30, 46, 62, 78]

  return scene([
    box({ at: [0, 0, 0], size: [78, 104, 4], tones: { top: "dark" } }),
    box({ at: [6, 10, 4], size: [66, 88, 1.5] }),
    ...rows.flatMap((y, index) => [
      box({ at: [13, y, 5.5], size: [7, 7, 1], tones: { top: index === 0 ? "accent" : "light" } }),
      line([
        [26, y + 3.5, 5.5],
        [index % 2 === 0 ? 62 : 54, y + 3.5, 5.5],
      ]),
    ]),
    box({ at: [26, 2, 4], size: [26, 12, 6], tones: { top: "mid", front: "dark", right: "deep" } }),
  ])
})
