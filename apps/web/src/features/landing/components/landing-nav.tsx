import * as stylex from "@stylexjs/stylex"
import { TaiyoLogoLockup } from "@taiyomoe/ui/components/logos/taiyo-logo-lockup"
import { scene, sceneFont } from "@taiyomoe/ui/styles/scene.stylex"
import { breakpoints, consts, font, motion, text } from "@taiyomoe/ui/styles/tokens.stylex"
import { Link } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { SunLink } from "@/components/buttons/sun-link"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  lockup: {
    gap: { default: "0.5rem", [breakpoints.sm]: "0.75rem" },
    fontFamily: sceneFont.display,
    fontSize: { default: "21px", [breakpoints.sm]: "23px" },
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
  header: {
    insetInline: 0,
    position: "fixed",
    transitionDuration: "200ms",
    transitionProperty: "background-color, border-color, backdrop-filter",
    transitionTimingFunction: motion.easeOut,
    zIndex: 50,
    // Below the status bar of a home-screen app, and clear of a notch on a phone held sideways.
    paddingLeft: "env(safe-area-inset-left, 0px)",
    paddingRight: "env(safe-area-inset-right, 0px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
    top: 0,
  },
  headerAtTop: {
    borderBottomColor: "transparent",
    borderBottomStyle: "solid",
    borderBottomWidth: "1px",
  },
  headerScrolled: {
    backdropFilter: "blur(14px)",
    backgroundColor: `color-mix(in srgb, ${scene.night} 72%, transparent)`,
    borderBottomColor: `color-mix(in srgb, ${scene.paper} 8%, transparent)`,
    borderBottomStyle: "solid",
    borderBottomWidth: "1px",
  },
  bar: {
    marginInline: "auto",
    paddingBlock: "1rem",
    paddingInline: "clamp(1.25rem,4vw,2.5rem)",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    maxWidth: "75rem",
  },
  brand: {
    color: scene.paper,
    textDecorationLine: "none",
  },
  links: {
    gap: "1.875rem",
    alignItems: "center",
    display: { default: "none", [breakpoints.sm]: "flex" },
  },
  // Text links get a taller hit area than their line box, without moving the row.
  link: {
    marginBlock: "-0.75rem",
    paddingBlock: "0.75rem",
    color: {
      default: `color-mix(in srgb, ${scene.paper} 72%, transparent)`,
      // A tap fires a hover that sticks until the next tap elsewhere.
      ":hover": { default: null, [consts.hover]: scene.paper },
    },
    fontFamily: font.sans,
    fontSize: text.base,
    fontWeight: font.weightBold,
    textDecorationLine: "none",
    transitionDuration: motion.hover,
    transitionProperty: "color",
    transitionTimingFunction: "ease",
  },
  actions: {
    gap: "0.875rem",
    alignItems: "center",
    display: "flex",
  },
  signIn: {
    marginBlock: "-0.75rem",
    paddingBlock: "0.75rem",
    color: scene.paper,
    display: { default: "none", [breakpoints.sm]: "inline" },
    fontFamily: font.sans,
    fontSize: text.base,
    fontWeight: font.weightBold,
    textDecorationLine: "none",
  },
  // On a phone the lockup and the call to action share one row, so the button tightens up
  // rather than running off the right edge; it stays 44px tall for the thumb.
  cta: {
    paddingInline: { default: "1rem", [breakpoints.sm]: "1.5rem" },
    fontSize: { default: "0.875rem", [breakpoints.sm]: text.base },
    whiteSpace: "nowrap",
    minHeight: { default: "2.75rem", [breakpoints.sm]: "3rem" },
  },
})

export const LandingNav = () => {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
    }

    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  return (
    <header sx={[styles.header, scrolled ? styles.headerScrolled : styles.headerAtTop]}>
      <div sx={styles.bar}>
        <Link to="/" {...stylex.props(styles.brand)}>
          <TaiyoLogoLockup sx={styles.lockup} />
        </Link>
        <nav sx={styles.links}>
          <a href="#media" sx={styles.link}>
            {m.landing_nav_browse()}
          </a>
          <a href="#reviews" sx={styles.link}>
            {m.landing_nav_reviews()}
          </a>
        </nav>
        <div sx={styles.actions}>
          <Link to="/auth/sign-in" {...stylex.props(styles.signIn)}>
            {m.auth_sign_in()}
          </Link>
          <SunLink to="/auth/sign-up" size="md" sx={styles.cta}>
            {m.landing_nav_start()}
          </SunLink>
        </div>
      </div>
    </header>
  )
}
