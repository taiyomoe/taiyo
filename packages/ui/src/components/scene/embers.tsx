import * as stylex from "@stylexjs/stylex"
import { useMemo } from "react"
import type { CSSVariables } from "../../styles/sx"
import { scene } from "../../styles/scene.stylex"
import { consts } from "../../styles/tokens.stylex"
import { rand, round } from "../../utils/scene/deterministic"
const build = (count: number) =>
  Array.from({ length: count }).map((_, i) => {
    const size = round(2 + rand(i + 100) * 4)

    return {
      id: i,
      left: round(rand(i) * 100),
      size,
      delay: round(rand(i + 200) * 9),
      dur: round(9 + rand(i + 300) * 9),
      drift: `${round(rand(i + 400) * 120 - 60)}px`,
      glow: round(size * 3),
      gold: rand(i + 500) > 0.5,
    }
  })
const styles = stylex.create({
  field: {
    inset: 0,
    overflow: "hidden",
    // The embers exist only to drift upwards; standing still at the bottom edge they would read as
    // stray dots, so reduced motion leaves them out.
    display: { default: null, [consts.reducedMotion]: "none" },
    pointerEvents: "none",
    position: "absolute",
  },
  ember: {
    borderRadius: "50%",
    position: "absolute",
    bottom: "-10px",
  },
})

export const Embers = ({ count = 26 }: { count?: number }) => {
  const embers = useMemo(() => build(count), [count])
  const emberProps = stylex.props(styles.ember)

  return (
    <div sx={styles.field}>
      {embers.map((ember) => {
        const style: CSSVariables = {
          ...emberProps.style,
          left: `${ember.left}%`,
          width: ember.size,
          height: ember.size,
          background: ember.gold ? scene.goldLight : scene.ember,
          boxShadow: `0 0 ${ember.glow}px ${ember.gold ? scene.gold : scene.brand}`,
          "--drift": ember.drift,
          animation: `scene-ember-rise ${ember.dur}s linear ${ember.delay}s infinite`,
        }

        return <span key={ember.id} className={emberProps.className} style={style} />
      })}
    </div>
  )
}
