import * as stylex from "@stylexjs/stylex"
import { scene } from "@taiyomoe/ui/styles/scene.stylex"
import { captchaQueries } from "@/features/auth/components/auth.stylex"

export const authFormStyles = stylex.create({
  stack: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
  },
  fields: {
    gap: "1rem",
    display: "flex",
    flexDirection: "column",
  },
  row: {
    gap: "0.75rem",
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
  // The padding widens the hit area under a finger; the margin gives the space back when the
  // link is a flex item, and has no effect when it sits inline in a sentence.
  link: {
    marginBlock: "-0.5rem",
    paddingBlock: "0.5rem",
    color: scene.goldLight,
    fontWeight: 700,
    textDecorationLine: { default: "none", ":hover": "underline" },
  },
  textButton: {
    borderStyle: "none",
    paddingInline: 0,
    backgroundColor: "transparent",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  linkNoWrap: {
    fontSize: "0.875rem",
    whiteSpace: "nowrap",
  },
  footer: {
    color: `color-mix(in srgb, ${scene.paper} 55%, transparent)`,
    fontSize: "0.875rem",
    textAlign: "center",
    marginTop: "1.5rem",
  },
  submit: {
    marginTop: "0.5rem",
  },
  confirmation: {
    gap: "1rem",
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    textAlign: "center",
  },
  confirmationBadge: {
    borderRadius: "9999px",
    alignItems: "center",
    backgroundColor: `color-mix(in srgb, ${scene.gold} 10%, transparent)`,
    color: scene.gold,
    display: "flex",
    justifyContent: "center",
    height: "3rem",
    width: "3rem",
  },
  confirmationIcon: {
    height: "1.5rem",
    width: "1.5rem",
  },
  confirmationText: {
    color: `color-mix(in srgb, ${scene.paper} 60%, transparent)`,
    fontSize: "0.875rem",
  },
  confirmationAction: {
    height: "3rem",
    width: "100%",
  },
  captchaGroup: {
    gap: "0.75rem",
    display: "flex",
    flexDirection: "column",
    marginTop: "0.5rem",
  },
  // The Turnstile widget is an iframe Cloudflare's script injects after hydration: until then
  // its container is empty, and the widget arriving pushed the submit button down by its height,
  // under a finger already on its way to it. The slot holds the widget's size from the first
  // paint: 65px for the flexible widget, 140px for the compact one that `useCaptchaSize` picks
  // below 22.25rem, the same query here so the server's markup already reserves the right one.
  captchaSlot: {
    minHeight: { default: "65px", [captchaQueries.compact]: "140px" },
  },
})
