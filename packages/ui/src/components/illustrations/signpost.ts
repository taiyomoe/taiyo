import { type Part, type Illustration, box, face, scene, illustration } from "./iso"

export const SignpostIllustration: Illustration = illustration(() => {
  const arrow = (z: number, from: number, to: number, accent: boolean): Part[] => {
    const tip = to + Math.sign(to - from) * 10
    const [y0, y1, height] = [6, 10, 16]
    const tone = accent ? "accent" : "light"

    return [
      face(
        [
          [from, y0, z + height],
          [to, y0, z + height],
          [to, y1, z + height],
          [from, y1, z + height],
        ],
        "mid",
      ),
      ...(to > from
        ? [
            face(
              [
                [to, y0, z + height],
                [tip, y0, z + height / 2],
                [tip, y1, z + height / 2],
                [to, y1, z + height],
              ],
              "dark",
            ),
          ]
        : []),
      face(
        [
          [from, y1, z],
          [to, y1, z],
          [tip, y1, z + height / 2],
          [to, y1, z + height],
          [from, y1, z + height],
        ],
        tone,
      ),
    ]
  }

  return scene([
    box({ at: [-14, -14, 0], size: [34, 34, 6] }),
    box({ at: [0, 0, 6], size: [6, 6, 104] }),
    ...arrow(80, -6, 54, true),
    ...arrow(54, 12, -44, false),
  ])
})
