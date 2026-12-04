import { type Part, type Vec, type Illustration, box, line, scene, illustration } from "./iso"

export const MeetingIllustration: Illustration = illustration(() => {
  const chair = (x: number, y: number, facing: "x" | "y"): Part[] => {
    const seat: Vec = facing === "y" ? [26, 24, 3] : [24, 26, 3]
    const backrest =
      facing === "y"
        ? box({ at: [x, y + seat[1], 27], size: [seat[0], 3, 24] })
        : box({ at: [x + seat[0], y, 27], size: [3, seat[1], 24] })
    const [cx, cy] = [x + seat[0] / 2, y + seat[1] / 2]

    return [
      line([
        [cx - 12, cy, 0],
        [cx + 12, cy, 0],
      ]),
      line([
        [cx, cy - 12, 0],
        [cx, cy + 12, 0],
      ]),
      box({ at: [cx - 1.5, cy - 1.5, 0], size: [3, 3, 24] }),
      box({ at: [x, y, 24], size: seat }),
      backrest,
    ]
  }
  const leg = (x: number, y: number) => box({ at: [x, y, 0], size: [5, 5, 44] })

  return scene([
    leg(2, 2),
    leg(78, 2),
    leg(2, 58),
    leg(78, 58),
    box({ at: [0, 0, 44], size: [85, 65, 5] }),
    ...chair(98, 18, "x"),
    ...chair(24, 78, "y"),
  ])
})
