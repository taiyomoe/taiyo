import addonDocs from "@storybook/addon-docs"
import { withThemeByClassName } from "@storybook/addon-themes"
import { definePreview } from "@storybook/react-vite"
import * as stylex from "@stylexjs/stylex"
import { themeRoot } from "@taiyomoe/ui/styles/themes"
import "@taiyomoe/ui/style.css"

const styles = stylex.create({
  canvas: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    isolation: "isolate",
    justifyContent: "center",
    position: "relative",
    height: "100%",
  },
})

export default definePreview({
  addons: [addonDocs()],
  initialGlobals: { theme: "light" },
  parameters: {
    backgrounds: { disable: true },
  },
  decorators: [
    withThemeByClassName({
      themes: {
        light: stylex.props(themeRoot(false)).className ?? "",
        dark: stylex.props(themeRoot(true)).className ?? "",
      },
      defaultTheme: "light",
    }),
    (Story) => (
      <div {...stylex.props(styles.canvas)}>
        <Story />
      </div>
    ),
  ],
})
