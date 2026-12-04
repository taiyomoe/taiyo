import { type Illustration, box, face, line, scene, illustration } from "./iso"

export const OpenBookIllustration: Illustration = illustration(() => {
  const [width, depth] = [56, 76]
  const pageHeight = (x: number) => 4 + (Math.abs(x - width) / width) * 8

  return scene([
    box({
      at: [-3, -3, 0],
      size: [width * 2 + 6, depth + 6, 2],
      tones: { top: "accent", front: "accentDark", right: "accentDark" },
    }),
    face(
      [
        [0, depth, 2],
        [width, depth, 2],
        [width, depth, 4],
        [0, depth, 12],
      ],
      "mid",
    ),
    face(
      [
        [0, 0, 12],
        [width, 0, 4],
        [width, depth, 4],
        [0, depth, 12],
      ],
      "light",
    ),
    face(
      [
        [width, 0, 4],
        [width * 2, 0, 12],
        [width * 2, depth, 12],
        [width, depth, 4],
      ],
      "light",
    ),
    face(
      [
        [width, depth, 2],
        [width * 2, depth, 2],
        [width * 2, depth, 12],
        [width, depth, 4],
      ],
      "mid",
    ),
    face(
      [
        [width * 2, 0, 2],
        [width * 2, depth, 2],
        [width * 2, depth, 12],
        [width * 2, 0, 12],
      ],
      "dark",
    ),
    ...[18, 30, 42].map((y) =>
      line([
        [width + 10, y, pageHeight(width + 10)],
        [width * 2 - 10, y, pageHeight(width * 2 - 10)],
      ]),
    ),
    face(
      [
        [width - 3, depth, 4],
        [width + 3, depth, 4],
        [width + 6, depth + 16, 0],
        [width + 3, depth + 13, 0],
        [width, depth + 16, 0],
      ],
      "accentDark",
    ),
  ])
})
