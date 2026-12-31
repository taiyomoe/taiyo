import { type Illustration, box, scene, illustration } from "./iso"

export const ChartIllustration: Illustration = illustration(() =>
  scene([
    box({ at: [0, 0, 0], size: [104, 58, 4] }),
    ...[14, 26, 18, 38].map((height, index) =>
      box({
        at: [12 + index * 22, 20, 4],
        size: [14, 18, height],
        tones:
          index === 3
            ? { top: "accent", front: "accentDark", right: "accentDark" }
            : { front: "light" },
      }),
    ),
  ]),
)
