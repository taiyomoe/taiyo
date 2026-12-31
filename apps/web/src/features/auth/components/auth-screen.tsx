import type { ReactNode } from "react"
import * as stylex from "@stylexjs/stylex"
import { TaiyoLogoLockup } from "@taiyomoe/ui/components/logos/taiyo-logo-lockup"
import { scene, sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { AuthScene } from "@/features/auth/components/scene/auth-scene"

const styles = stylex.create({
  screen: {
    overflow: "hidden",
    backgroundColor: scene.night,
    color: scene.paper,
    display: "grid",
    gridTemplateColumns: { [breakpoints.lg]: "1.05fr 0.95fr", default: null },
    height: "100svh",
  },
  panel: {
    paddingBlock: "2rem",
    paddingInline: "clamp(28px,5vw,76px)",
    backgroundImage: `linear-gradient(180deg, ${scene.nightRaised}, ${scene.night})`,
    display: "flex",
    flexDirection: "column",
    scrollbarWidth: "none",
    height: "100svh",
    overflowY: "auto",
  },
  // Auto margins centre the form while it fits, and let it start at the top once it is taller
  // than the screen: centring with justify-content pushed its top out of the scrollable area.
  //
  // Centred, the column moves as a whole whenever it grows: a request error under the submit
  // button would lift that button by half the alert's height. So the column holds the room of a
  // one-line alert and its gap (0.75rem of padding twice, a 1.25rem line, a 1px border twice, the
  // stack's 1.25rem gap) under its last line, and gives it back when the alert is there: the total
  // stays the same, and nothing above the alert moves.
  column: {
    marginBlock: "auto",
    marginInline: "auto",
    maxWidth: "26.875rem",
    paddingBottom: { default: "calc(4rem + 2px)", ":has([data-request-error])": 0 },
    width: "100%",
  },
  // The scene, and the logo in it, only show from `lg`: below that, this is the way home.
  home: {
    paddingBlock: "0.5rem",
    color: scene.paper,
    display: { default: "flex", [breakpoints.lg]: "none" },
    textDecorationLine: "none",
    marginBottom: "1.25rem",
    marginTop: "-0.5rem",
    width: "fit-content",
  },
  lockup: {
    gap: "0.625rem",
    fontFamily: sceneFont.display,
    fontSize: "22px",
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
})

export const AuthScreen = ({ children }: { children: ReactNode }) => (
  <div data-auth-screen sx={styles.screen}>
    <AuthScene />
    <div sx={styles.panel}>
      <div sx={styles.column}>
        <Link to="/" {...stylex.props(styles.home)}>
          <TaiyoLogoLockup sx={styles.lockup} />
        </Link>
        {children}
      </div>
    </div>
  </div>
)
