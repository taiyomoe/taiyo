import { type Vec, type Illustration, face, line, scene, illustration } from "./iso"

export const PaperPlaneIllustration: Illustration = illustration(() => {
  const nose: Vec = [0, -74, 34]
  const tail: Vec = [0, 0, 30]

  return scene([
    ...Array.from({ length: 6 }, (_, index) => {
      const point = (t: number): Vec => [
        -6 - 30 * t,
        14 + 70 * t,
        26 - 26 * t + 10 * Math.sin(t * Math.PI),
      ]
      const t = index / 6

      return line([point(t), point(t + 0.08)])
    }),
    face([nose, tail, [-30, 4, 38]], "mid"),
    face([nose, tail, [0, 2, 16]], "accent"),
    face([nose, tail, [30, 4, 38]], "light"),
  ])
})
