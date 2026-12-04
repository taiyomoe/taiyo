import { type Part, type Illustration, box, face, line, scene, illustration } from "./iso"

export const BubblesIllustration: Illustration = illustration(() => {
  const bubble = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    accent: boolean,
  ): Part[] => {
    const front = y + 8

    return [
      box({
        at: [x, y, z],
        size: [w, 8, h],
        tones: { front: accent ? "accent" : "light", right: accent ? "accentDark" : "dark" },
      }),
      face(
        [
          [x + 12, front, z],
          [x + 28, front, z],
          [x + 6, front, z - 14],
        ],
        accent ? "accent" : "light",
      ),
      ...[0.7, 0.5, 0.3].map((t, index) =>
        line([
          [x + 12, front, z + h * t],
          [x + w - (index === 2 ? 34 : 12), front, z + h * t],
        ]),
      ),
    ]
  }

  return scene([...bubble(56, -26, 58, 62, 38, true), ...bubble(0, 0, 20, 84, 50, false)])
})
