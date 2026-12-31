import { createSunset } from "./scene/sunset"
import "./styles.css"

const canvas = document.querySelector<HTMLCanvasElement>("#sunset")

if (canvas !== null) {
  try {
    createSunset(canvas)
  } catch {
    canvas.dataset.still = ""
  }
}
