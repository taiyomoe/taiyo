import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "vitest"
import plugin from "../plugin"

// oxlint-disable-next-line typescript/strict-void-return
RuleTester.describe = describe
RuleTester.it = it

new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } }).run(
  "no-raw-colors",
  plugin.rules["no-raw-colors"],
  {
    valid: [
      "const s = stylex.create({ a: { color: colors.foreground } })",
      `const s = stylex.create({ a: { backgroundColor: \`color-mix(in srgb, \${colors.primary} 20%, transparent)\` } })`,
      'const s = stylex.create({ a: { maskImage: "linear-gradient(#000, transparent)" } })',
      'const tag = { label: "Comments", color: "pink" }',
      'const href = "#faq"',
      'import { colors } from "@taiyomoe/ui/styles/tokens.stylex"',
      {
        code: 'export const p = stylex.defineConsts({ night: "#120a07" })',
        filename: "/repo/apps/web/src/features/x/x.stylex.ts",
      },
      {
        code: 'import { palette } from "./palette.stylex"\nexport const t = stylex.createTheme(colors, { a: "#fff" })',
        filename: "/repo/packages/ui/src/styles/themes.ts",
      },
      {
        code: 'import { palette } from "./palette.stylex"\nexport const t = stylex.createTheme(colors, { a: "#fff" })',
        filename: String.raw`C:\repo\packages\ui\src\styles\themes.ts`,
      },
    ],
    invalid: [
      {
        code: 'const s = stylex.create({ a: { color: "#fff" } })',
        errors: [{ messageId: "rawColor" }],
      },
      {
        code: 'const s = stylex.create({ a: { boxShadow: "0 1px 2px rgb(0 0 0 / 24%)" } })',
        errors: [{ messageId: "rawColor" }],
      },
      {
        code: `const s = stylex.create({ a: { color: \`color-mix(in srgb, \${colors.primary}, oklch(70% 0 0))\` } })`,
        errors: [{ messageId: "rawColor" }],
      },
      {
        code: 'const s = stylex.create({ a: { color: { default: "white", ":hover": "black" } } })',
        errors: [{ messageId: "rawColor" }, { messageId: "rawColor" }],
      },
      {
        code: 'const A = () => <path fill="black" />',
        errors: [{ messageId: "rawColor" }],
      },
      {
        code: 'const DIM = "rgba(9, 9, 11, 0.64)"',
        errors: [{ messageId: "rawColor" }],
      },
      {
        code: 'import { palette } from "@taiyomoe/ui/styles/palette.stylex"',
        filename: "/repo/apps/web/src/features/x/x.tsx",
        errors: [{ messageId: "paletteImport" }],
      },
    ],
  },
)
