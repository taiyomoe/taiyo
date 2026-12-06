---
name: write-storybook-story
description: Use when adding or rewriting a Storybook story for a `@taiyomoe/ui` component in `apps/storybook/src/stories/`, or when the user asks to "document" / "add a story for" a component. Covers which stories to write, composition invariants of the trickier primitives, modal rules and the paired `.docs.mdx`. Do NOT use for stories outside `apps/storybook/`.
---

# write-storybook-story

Stories are CSF Next (`preview.meta()` / `meta.story()`) in `apps/storybook/src/stories/<PascalName>.stories.tsx`, titled `"UI/<PascalName>"`, with a paired `<PascalName>.docs.mdx`. Copy the shape of `Badge.stories.tsx` and `Badge.docs.mdx`. Layout wrappers are StyleX (`stylex.create` + `sx` on host elements); there is no utility-class framework, so never write `className="flex gap-2"`.

## Workflow

1. Read the component in `packages/ui/src/components/ui/<kebab-name>.tsx` and list its real props, variant unions and exported parts. Never invent a story for a prop or state the component does not have.
2. Write the stories, then the docs. Every `<Canvas of={Stories.X} />` must name an exported story; the `<Meta title>`, the `# H1` and the story title match; the source link points at `packages/ui/src/components/ui/<name>.tsx`; the `## Feedback` block stays verbatim.
3. `pnpm lint`, then check the story renders (see `packages/ui/STYLEX.md`, Verification).

## Which stories

| Prop / state                                                     | Story                                               |
| ---------------------------------------------------------------- | --------------------------------------------------- |
| A union with 2+ values (`variant`, `size`, `side`, `align`)      | ONE showcase per axis rendering every value side by side (`Variants`, `Sizes`, `Sides`) |
| A boolean or `aria-*` that flips a visible state                 | One story named after it (`Disabled`, `Invalid`, `Loading`) |
| Compositional parts (`MeterLabel`, `MeterValue`)                 | One `WithLabel` / `WithValue` story                 |
| Data props, event handlers                                       | None: `Default` + controls, `args: { onClick: fn() }` in meta |

Never write N stories that differ by one value of the same prop (`Top`/`Right`/`Bottom`/`Left`): collapse them into one showcase, with one trigger per value for overlays. A single non-default direction (`Vertical`) may stand alone. Showcase stories use `render` with hardcoded instances, not args; `argTypes` options mirror the real union.

Keep each story's JSX in its own `render`: no top-of-file wrapper components or render helpers (a reader should follow a story without jumping around). Demo-data constants and a meta-level layout wrapper are fine.

## Composition invariants

- **Menu**: every item, checkbox item, radio group and submenu lives inside a `MenuGroup`, even without a label. Where you would put a `MenuSeparator`, split into two groups around it.
- **Command**: `CommandEmpty` goes right after `CommandInput`, not inside `CommandList`; `CommandFooter` goes inside `<Command>` after `<CommandPanel>`.
- **Combobox** `multiple`: `<ComboboxChips><ComboboxValue>{(value) => … <ComboboxChipsInput />}</ComboboxValue></ComboboxChips>`, not the single-select `ComboboxInput`.
- **Autocomplete**: `AutocompleteEmpty` goes directly in `AutocompletePopup` before `AutocompleteList`; the root takes `items`, the list renders function-children over `{ value, label }`; `defaultValue` is the input string.

## Never auto-open a full-page modal

Command, Dialog, AlertDialog, Drawer and Sheet stories never pass `defaultOpen` or `open`, not even in a showcase: the docs page renders every story at once, and a modal open on mount leaks over its neighbours and the addon panels. To show an inner state, keep the trigger and pre-seed the control (`<CommandInput defaultValue="zzz" />` for an empty palette). Anchored popups (Tooltip, Popover, PreviewCard, Menu, Select, Combobox), Collapsible, Accordion and Sidebar may open by default.
