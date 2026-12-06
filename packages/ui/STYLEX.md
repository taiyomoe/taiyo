# Authoring components with StyleX (packages/ui)

StyleX only; there is no utility-class framework anywhere in the monorepo. `button.tsx`, `separator.tsx` and `skeleton.tsx` are the reference files. The lint rules (`taiyo/*`, `@stylexjs/*`) already reject raw colours, palette imports outside `src/styles`, inline queries, `sx` on third-party components, `sx` in files that don't import StyleX, and style-level conditions; this file covers what they cannot.

## Conventions

1. **`sx` (typed `Sx`, not `stylex.StyleXStyles`) is the last argument to `stylex.props()`** so caller overrides win. `className` and `style` stay plain pass-throughs: `className={cn(styleProps.className, className)}`, `style={{ ...styleProps.style, ...style }}`.
2. **A component never knows which theme is live.** If light and dark need different values, add a semantic token pair (light in `colors`/`shadows`, dark in `darkColors`/`darkShadows` in `themes.ts`) instead of branching. Import tokens by relative path (`../../styles/tokens.stylex`): the StyleX compiler cannot resolve tsconfig aliases for token files. Art direction that is not a UI role goes in a `defineConsts` in a `*.stylex.ts` file beside the feature. Plain CSS reads `--taiyo-*` custom properties: add a key to `cssVars` in `themes.ts` rather than writing a colour in CSS.
3. **Concentric radii.** An element inside a rounded, padded container takes `calc(<container radius> - <container padding>)`, never a fixed step from the scale. A `radius.sm` row inside a `radius.xl` popup reads as a square corner fighting a round one, the most common way the system looks cheap.
4. **A chip is one object.** Multi-part chips (a keyboard chord, a segmented value) get ONE surface on the container, with the parts as plain content; see `kbd.tsx` and its `KbdSurface` context.
5. **Design language** (do not regress it):
   - raised surfaces: `shadows.raised` (cards) / `shadows.overlay` (popups) plus a `::before` layer with `shadows.edge`.
   - sunken rails and tracks (slider rail, progress/meter track, unchecked switch, tabs list): `colors.well` + `shadows.sunken`.
   - pills: buttons, badges, tabs use `radius.full`; fields, menus, popovers `radius.xl`; cards, dialogs `radius.xxl`.
   - floating surfaces (menus, popovers, select/combobox/autocomplete popups, tooltips, toasts, dialogs, drawers, sheets) use `backgroundClip: "border-box"`: their `colors.border` hairline is translucent, and with `padding-box` whatever sits behind shows through the ring. Resting surfaces keep `padding-box`.

## Motion

Every component that opens and closes animates, with timings from `motion` in `tokens.stylex.ts`, never literals. Entrances are longer than exits, all with `motion.easeOut`.

| Surface                                                       | Enter                | Exit                |
| ------------------------------------------------------------- | -------------------- | ------------------- |
| Anchored popups (menu, select, combobox, popover, tooltip, …) | `motion.enter`       | `motion.exit`       |
| Dialogs, sheets, the command palette, accordion/collapsible   | `motion.enterLarge`  | `motion.exitLarge`  |
| The sidebar's slide and the navbar parts that follow it       | `motion.slide`       | `motion.slide`      |
| The drawer, which follows the finger (`motion.drawerEase`)    | `motion.drawerEnter` | `motion.drawerExit` |

Anchored popups take `transitions.popup` from `recipes.ts` first in `stylex.props()`. The animated element must be the one Base UI puts `data-starting-style`/`data-ending-style` on (the `Popup` part): Base UI waits for that element's transitions before unmounting, so a wrapper never animates out.

## Selection indicators and chevrons

- **The check goes on the right** in every list that marks a selection; the left edge belongs to the item's icon. The indicator column is a fixed `1rem` so the popup keeps its width, and the indicator comes AFTER the label in the DOM (placed first with `gridColumnStart`, auto-placement pushes the label to a second row).
- **Chevrons react to their popup**: the trigger spreads `stylex.defaultMarker()`, the chevron keys off `stylex.when.ancestor("[data-popup-open]")`. Down chevrons flip 180°, side chevrons rotate 90°, on `motion.enter` / `motion.easeOut`.

## Proportions, measured off the reference

Measured on the reference mockup, as ratios to the control's font size:

| Ratio                              | Value                               |
| ---------------------------------- | ----------------------------------- |
| field height / font-size           | **2.87**                            |
| leading glyph / font-size          | **0.87**                            |
| keycap chip height / font-size     | **1.53**                            |
| keycap corner radius / chip height | **0.35** (rounded rect, NOT a pill) |

Surface steps in sRGB luminance: page → field ≈ +14, field → keycap fill ≈ +22, keycap fill → keycap border ≈ +28. Before changing a proportion, measure: serve the reference over `python3 -m http.server`, load it into a canvas in headless Chrome and scan luminance rows for edges. Eyeballing a JPEG produced two rounds of wrong guesses.

## Calibrating light against dark

Dark is the reference; light is derived from it. The themes must _behave_ the same, not look the same:

- **Elevation moves toward the light.** Dark stacks up from near-black (bg 12 → well 25 → field 27 → card 30 → popover 32 → keycap 49); light stacks up toward white (page 236 → well 231 → field 250 → card 253 → popover 255). The light page cannot be near-white, or a white card has nothing to rise above.
- **What carries separation flips.** A dark keycap is a lighter fill with a lighter hairline; a light one is white with a DARKER hairline. A light switch thumb is held off its track only by `shadows.thumb`.
- **Surface tokens stay opaque in both themes.** Alpha is fine for `muted`/`accent`/`border` (deliberately surface-relative) and wrong for any step of the elevation stack: a black-alpha `well` vanished on a white popover and was heavy on the page.
- **Foreground greys are matched by contrast ratio, not palette step** (dark muted is 5.8:1 against its background; light's was chosen to hit the same ratio).

## StyleX behaviours the lint does not catch

- Attribute selectors (`"[data-checked]"`, `'[data-orientation="vertical"]'`) all share one priority: when two can match at once, later source order wins. When one must beat a pseudo-class on the same property, split it into its own style passed later to `stylex.props()`.
- Two overlapping `breakpoints`/`containers` keys on one property do NOT resolve by width (same priority, sorted by value): nest the wider query inside the narrower one, `{ default: "span 12", [containers["2xl"]]: { default: "span 6", [containers["5xl"]]: "span 4" } }`.
- `stylex.when.*` keys are legal only at the FIRST level of a condition object, and only once per property. When a `when`-driven property also needs a breakpoint, hoist the breakpoint into a custom property on the ancestor and read `var(--…)` in the descendant.
- `stylex.createTheme()` re-declares the WHOLE group even with a partial override, silently resetting a subtree to light. To force a subtree dark, spread `themeRoot(true)`; to re-point one value, set the `--taiyo-*` custom property.
- `stylex.defineMarker()` compiles only bound to a named export in a `*.stylex.ts` file; all markers live in `src/styles/markers.stylex.ts`.
- `animationName` accepts only a `stylex.keyframes()` handle. To use a global `@keyframes` (the scene animations in `apps/web/src/styles.css`), set `animation` through `style` merged with `stylex.props(...).style`.
- **`default: null` in a MODIFIER style erases the base value**: `null` means "no declaration for this branch", not "keep the earlier one". In a modifier the default must repeat the base's value. This caused three silent bugs (rows with no separator, toasts stacked with `transform: none`, a 0px tab underline).
- Two StyleX styles merged as separate class STRINGS by a third party (react-day-picker's `classNames`) lose StyleX's conflict resolution, and shorthand-vs-shorthand becomes a coin flip. Put the winning declaration in `structural.css` with `!important`.
- `@stylexjs/sort-keys` is a CSS-priority order, not alphabetical, and its fixer moves one key per pass: run `pnpm lint:fix` until the count stops shrinking, then `pnpm format:fix`.

## Icons

A component sizes the icons a consumer puts in it with `--taiyo-icon-size`, declared in its own styles (`"--taiyo-icon-size": { default: "1.125rem", [breakpoints.sm]: "1rem" }`); one rule in `structural.css` applies it to every `svg`. The nearest component that sets it wins. Where nothing sets it, the icon keeps its 24px attributes and overflows every control: audit stories for any `svg` rendering at exactly 24px.

## Cascade layers

Every app's `stylex.vite()` declares `useCSSLayers: { before: ["base", "structural"] }` (a unit test keeps web and maintenance in step):

- `base` (`reset.css`, `globals.css`) must lose to everything: an unlayered `* { padding: 0 }` would outrank every component's padding.
- `structural` (`structural.css`) may add declarations StyleX does not set, and needs `!important` to override one. Forgetting that is silent.
- `stylex.priority*`: components, which win by default. Unlayered CSS (an app's `styles.css`) beats all three, which is how `apps/web`'s `[data-auth-fields]` reaches into @taiyomoe/ui.

## Recipes

- Focus rings use `outline`, not a box-shadow ring (it would muddy the elevation shadows). Buttons: `outline: { default: "none", ":focus-visible": "2px solid <ring>" }`, `outlineOffset: 1`. Fields: `field.focus` first in `stylex.props()`, `field.invalid` after the field's own styles.
- Backdrops: `backdrop.base` plus `backdrop.fade`. Switch thumbs: `switches.thumb`, following the element that spreads `switchMarker`.
- Coarse-pointer tap targets: an `"::after"` with `content: { default: "none", [consts.pointerCoarse]: '""' }` plus its geometry.
- A wrapper reacting to the control inside it: `:has()` is banned, so put `data-disabled`/`aria-invalid` on the wrapper in JSX and match the attribute.
- Descendant styling of ARBITRARY children (a consumer's icon, a slot we do not render) goes in `structural.css` under `[data-slot="…"]` with `--taiyo-*` properties. Keep it minimal: children the component renders itself are styled in StyleX.
- State every part of a compound component needs (`size`, `variant`) goes through React context; StyleX has no arbitrary-depth ancestor selector.
- Variant maps: `stylex.props(styles.base, variantStyles[variant], sizeStyles[size], …, sx)`. `buttonVariants()` returns a class string only for foreign elements styled as buttons.

## Themes

`themeRoot(dark)` carries a theme: the dark `colors`/`shadows` overrides and the `--taiyo-*` properties. The apps put it on `<html>` in both themes so portals inherit it; a surface dark in both themes (the rankings podium) puts `themeRoot(true)` on its root. A custom property holding `var()` resolves where it is declared, which is why the `--taiyo-*` set is redeclared on every theme root. Keep the `--taiyo-` prefix for those and plain names for a component's own variables.

## Verification

`pnpm lint` type-checks and runs the StyleX lint rules, but some StyleX compile errors appear only in the bundler. Finish with the component's story rendering in Storybook (`curl -sf "http://localhost:6006/iframe.html?id=<story-id>"`, no `Unexpected 'stylex.create' call` in its log; `pnpm build` in `apps/storybook` is the thorough version), and look at it in BOTH themes.
