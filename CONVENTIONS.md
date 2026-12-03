# Opor conventions

How the Opor component library is built. Every component follows this document; Button (`@opor/primitives/button`,
`@opor/ui/button`) is the reference implementation.

## Packages

| Package | What it holds | Depends on |
|---|---|---|
| `@opor/tokens` | Design tokens: DTCG sources, built with Style Dictionary into CSS variables, Sass and JSON | nothing |
| `@opor/primitives` | Headless directives: state, keyboard, focus and ARIA. No templates, no styles | `@angular/core`, `@angular/common`, `@angular/cdk`, `@angular/aria`, `@angular/forms`, `rxjs` |
| `@opor/ui` | Styled components built on the primitives, using semantic tokens only | `@opor/primitives` (same version), `@opor/tokens` (CSS only) |

Nx enforces the direction with `@nx/enforce-module-boundaries` on the project tags: `type:primitives` may only import
`type:primitives`; `type:ui` may import `type:ui` and `type:primitives`; `type:tokens` imports nothing.

## Naming

| Item | Convention | Example |
|---|---|---|
| Packages | `@opor/tokens`, `@opor/primitives`, `@opor/ui` | |
| Entry point | One per component, flat path | `@opor/ui/button` |
| Selector | `opor-` + kebab-case | `opor-card` |
| Class | `Opor` + PascalCase, no suffix | `OporButton` |
| Primitive | Directive `Opor…Primitive` | `[oporButtonPrimitive]` |
| Directive on another element | camelCase selector | `[oporTooltip]="text"` |
| Harness | `Opor…Harness` in `/testing` | `@opor/ui/button/testing` |
| CSS variables | `--opor-*`; themes with `data-opor-theme` | `var(--opor-color-text)` |
| Files | kebab-case, no type suffix | `button/src/button.ts` |
| Storybook | `Opor UI/<Section>/<Component>` | `Opor UI/Actions/Button` |

## Rules

### Angular

- Standalone everything, `inject()`, signals: `input()`, `output()`, `computed()`, `linkedSignal()`. No `model()`
  (ESLint rejects it): see two-way values under Inputs.
- No NgModules, `@HostBinding`, `@HostListener`, `@Input` or `@Output`: use the `host: {}` metadata. ESLint rejects them.
  The one exception to `host: {}` is a listener it cannot express (a capture-phase listener): `addEventListener` in the
  constructor, removed in `DestroyRef.onDestroy`, with a comment saying why (see `OporButtonPrimitive`). The other
  exception is a behaviour shared as a function rather than a directive: `oporTooltipTrigger` (and `oporTooltip`, which
  draws it) has no `host` metadata, so it adds its listeners on the trigger in the bubble phase (and on the document,
  in the capture phase, only while the tip is open) and removes them on destroy. The Tooltip UI uses that function, not
  `hostDirectives`, so IconButton and NavItem can wire their own tooltip without a second directive on the host.
- `ChangeDetectionStrategy.OnPush` and `ViewEncapsulation.Emulated` on every UI component. ESLint checks both and rejects
  `ViewEncapsulation.ShadowDom` and `None`: Shadow DOM would cut the components off the app's global tokens and fonts.
- Styles in the component's own `.scss`, through `styleUrl`. ESLint rejects inline `styles` and `styleUrls`.
- `@angular/aria` is available. Use it in a primitive when it has the pattern (listbox, menu, tabs, tree, grid,
  combobox, toolbar, accordion). It has no button pattern, so `OporButtonPrimitive` is plain Angular.

### Selectors

- A component that is a native interactive element (`button`, `a`, `input`) uses an attribute selector,
  `button[opor-button], a[opor-button]`, so the element keeps its role, focus and the app's directives.
- Everything else is an element selector: `opor-card`.

### Inputs

- Generic names: what it is, not the data of an example (`label`, not `userName`).
- Fixed sets of values are exported union types (`OporButtonVariant`), never enums.
- Booleans start with `is` or `has` (`isDanger`, `isStatic`, `hasDivider`), except `disabled`, `loading` and
  `selected`. Use Angular's `booleanAttribute` transform, so `<button opor-button isDanger>` works. ESLint rejects any
  other name on an input with that transform.
- No aliases (`input('', { alias })`): ESLint's `no-input-rename` is on.
- Two-way values (`[(isChecked)]`, `[(value)]`, `[(isShown)]`, `[(isOpen)]`) are an `input()`, an `output()` named
  `<input>Change` and a `linkedSignal` that follows the input and holds what is on screen. Only the person emits the
  output, explicitly, in the method that changes the state; a value bound to the input or written by a form
  (`writeValue`) updates the `linkedSignal` without emitting. Never `model()`: after a form writes a value the model
  keeps the old one, and when the person changes it back to that old value nothing is emitted. A boolean two-way input
  takes `booleanAttribute`, so `<opor-password isShown>` starts it shown. The on/off controls take this from
  `OporCheckedControl` (`isChecked`) and the one-of-several ones from `OporSingleChoice` (`value`).
- `loading`, not `disabled`, while an action runs: the control keeps focus and announces when it starts and ends.
  `disabled` is for an action that is not available at all.
- "Coming soon" (an action that exists but is not available yet): `disabled isDisabledInteractive` on Button,
  IconButton or NavItem. It sets `aria-disabled`, stays in the tab order and ignores activation, so a tooltip on the
  control itself says why (`oporTooltip="Coming soon"`, or `description` on IconButton and NavItem). A wrapper
  (`<span oporTooltip>`) is only for a third-party or native control that is really `disabled`.
- Sizes are `xs | sm | md | lg`, `md` by default, from the `--opor-size-control-*` tokens.
- Tones come in two families. Labels and states name a **colour**: `OporTone` in `@opor/primitives/core`
  (`green | amber | red | violet | blue | neutral`), and each component takes the subset it draws (Badge and Status
  all six, `OporToastTone` green, amber, red and neutral). Badge and Status default to `neutral`. Messages name an
  **intent**: Callout's `info | warning | success | danger`. A tone outside the set warns in development
  (`oporWarnUnknownTone`), never falls back silently.
- Local size types are fine where a component only has two (`md | sm` on Callout, StatusDot, HealthLight); there is no
  shared size type.

### Slots

Projected content goes in named slots: `<ng-content select="[slot=name]" />`. Names are kebab-case and say where the
content goes: `icon-start`, `icon-end`, `actions`, `footer`. The default slot is the main content (the label).

```html
<button opor-button><svg slot="icon-start" lucidePlus></svg>New workflow</button>
```

An icon before the text is always `icon-start` (Button, NavItem, Option, Breadcrumb item). The one exception is
IconButton: the icon is its only content, so its slot is `icon`.

### Primitives and UI

- A primitive is a `@Directive` with no template and no styles. It holds state, keyboard, focus and ARIA, and is
  tested for behaviour and accessibility. ESLint rejects a `@Component` in `@opor/primitives`; stylelint rejects any
  style file there.
- A UI component applies its primitive with `hostDirectives`, forwarding the inputs (`inputs: ['disabled', 'loading']`),
  and reads its state with `inject(OporButtonPrimitive)`. It owns the template and the styles.
- UI styles use semantic tokens only, `var(--opor-*)`, with Emulated encapsulation. Stylelint rejects hex colours,
  colour functions, named colours, loose `px`, `rem`, `em`, `ms`, `s` and viewport units, `cubic-bezier()` and
  `steps()`, easing keywords other than `linear` and `ease`, a `z-index` or `font-weight` that is not a token, any
  `--opor-*` name that is not a semantic token, and redefining a token. A component's own values go in private custom
  properties: `--_height`, `--_bg`.
- Never mark the active or selected item with a bar on its start side. Stylelint rejects `border-left`,
  `border-inline-start` and inset shadows offset only along x; use the background, the text weight or colour, or a
  check.
- Everything a component adds to its host's content that is not the consumer's content (a spinner, a chevron, a count,
  a separator, the wrapper of a decorative icon slot, a live region) carries `data-opor-own`; text for screen readers
  only uses the class `opor-visually-hidden` (`a11y.visually-hidden`). `oporHasContent`, `oporTextOf` and the harnesses'
  `getText` leave both out. A wrapper that holds the consumer's text (the default slot, a description, a corner badge:
  Option `.title`, NavItem `.extra`, Breadcrumb `.crumb`) never carries it, or that text would be left out too.
- Disabled opacity: buttons (Button, IconButton) use `opacity.disabled` (0.35); rows and form controls (NavItem, Select
  and its options, Input, RadioGroup, Option, Stepper steps) use `opacity.disabled-control` (0.45), and so do the
  destructive buttons (Button `danger`, IconButton `isDanger`), so the red stays readable. There is no third value.
- Focus: controls use the `a11y.focus-ring` mixin (2px, outside). A row in a list (NavItem, a Select option, a
  vertical Stepper step) uses `a11y.focus-ring-inset` (the same ring drawn inside), so neighbouring rows and the list's
  edge never clip it. Fields (Input, Select) draw a 2px edge and halo with box-shadow, plus a transparent outline on
  `:focus` (Input) or `:focus-visible` (Select) that forced colours paint.
- Hover styles go inside `@media (hover: hover)`, so they do not stick after a tap.
- Icons are projected and set their own stroke: each component sets `stroke-width` on its slot from
  `--opor-icon-stroke` (or `--opor-icon-stroke-strong`, which Button uses at its sizes).

### Holding up under a global reset

The library must look the same in an app that loads Bootstrap 5 (or any reset) globally:

- Host rules are written as `:host(.opor-<name>…)` (the component sets that class in `host`), so they start at
  specificity 0-2-0 and outrank element rules such as Bootstrap's `a:hover` (0-1-1).
- A component on a native element includes `reset.native-control` (margin, border, font, text decoration, appearance)
  and sets its own `color`, `line-height`, `font-size`, `cursor` and `box-sizing`.
- Storybook loads Bootstrap's CSS in every story as the last stylesheet of the page (the harder order): a loader adds it
  and waits for it before the story renders, and every component style that arrives later is moved in front of it.
  The toolbar's "Bootstrap reset" toggle turns it off to compare.
- Under forced colours (Windows contrast themes) box-shadow edges disappear: `reset.native-control` gives native
  controls a transparent border there, which takes the system colour.

### Styling projected content

Projected nodes do not carry the component's encapsulation attribute. Style them with `::ng-deep`, always under one
of the component's own elements so it cannot leak: `.slot ::ng-deep > * { width: 100%; }`. Nowhere else.

A component never writes another component's private properties (`--_fg`, `--_bg-hover`): they are not an API and
change without notice. When a Button or IconButton sits on a dark surface (a toast, a code block) it takes
`surface="inverse"`; when something else needs a different look, add a public input to the inner component.

### Tests

- Jest 30 with `jest-preset-angular`, zoneless. `pnpm nx test primitives`, `pnpm nx test ui`.
- `pnpm nx typecheck primitives` type-checks the library and the specs (the specs use bundler resolution, so the
  wildcard paths resolve as they do for the build).
- Primitives: behaviour and accessibility, with the `toHaveNoAxeViolations()` matcher (axe in jsdom; colour contrast
  is checked in Storybook, not in jsdom).
- UI: through the component's harness (`TestbedHarnessEnvironment`), plus an axe check.
- Harness vocabulary. A group of choices (OptionGroup, RadioGroup, Select) has `getOptions(filters)`, `getSelected()`
  (the option's harness, or null) and `select(filters)`. A list that is not a choice names its parts
  (`getItems()`, `getSteps()`, `getCurrent()`). The filter on an element's visible text is `text`, matched with
  `getText()`; the accessible name of a component named by a `label` input is `getLabel()` (and its filter is
  `label`), which returns `string | null`: null when nothing names it that way, never an empty string. An on/off
  state is filtered with `checked` (`isChecked()` reads it). A "no option matches" error describes the filters with `oporDescribeFilters` (`@opor/ui/internal`), never
  `JSON.stringify`, which prints a RegExp as `{}`.
- Storybook runs axe on every story (`@storybook/addon-a11y`, `a11y.test: 'error'`), and `pnpm nx a11y-storybook ui`
  runs it on every built story in light and dark, with Bootstrap on and off (colour contrast included). CI runs it.

### Commits

Conventional Commits (`feat(ui): …`, `fix(primitives): …`, `build(ci): …`), so `nx release` derives the versions.
The scope is the package (`tokens`, `primitives`, `ui`) or a tooling scope (`storybook`, `eslint`, `stylelint`, `ci`,
`deps`, `release`). A breaking change says `!` and has a `BREAKING CHANGE:` footer. commitlint checks every message in
a `commit-msg` hook (installed by `pnpm install`) and in CI.

Versions: `primitives` and `ui` are a fixed release group (they always share a version, so `@opor/ui` x.y.z needs
`@opor/primitives` x.y.z); `tokens` versions on its own.

## Decisions

### Where shared helpers live

| Home | What goes there | Today |
|---|---|---|
| `@opor/primitives/core` | Behaviour shared by primitives and UI: ids, focus, keyboard, overlays, layers, motion timing, forms, announcements, dev warnings | `OporIdGenerator`, `oporId`, `oporFocusables`, `oporFocus`, `oporTabOut`, `oporNextIndex`, `oporDevWarn`, `OporAnnouncer`, `OporOverlay`, `oporConnectedPositions`, `oporAnchored`, `oporTrigger`, `oporLayer`, `oporExit`, `oporPresence`, `oporReducedMotion`, `OporCheckedControl` (on/off controls: Toggle, Checkbox), `OporSingleChoice` (one value out of several: Select, RadioGroup), `OporRovingChoice` (a radio group of buttons with a roving Tab stop: OptionGroup, Segmented), `OporPausableTimer`, `oporShortcut` and `OPOR_FOCUS_ACTION_SHORTCUT` (Alt+Shift+T), `OporToastStack` (the toast queue: one at a time, timeouts, pause, Undo), `OporClipboard` and `oporCopied` (copy and the "Copied" state, strings in the `copy` i18n group), `oporDownloadText`, `oporLandmark`, `oporOwnInModal`, `oporOptionItems`, `OPOR_FIELD_CONTROL`, `oporIdList`, `oporOptionalBoolean`, `oporOptionalNumber`, `oporSame`, `OporTone` and `OPOR_TONES` (the tone family of Badge, Status and Toast), `oporWarnUnknownTone` (dev warning for a tone outside a component's set), `oporBlockWhileInactive` (stops clicks on a disabled-but-focusable control), `oporInDocumentOrder` and `oporHasCount` (ordering and counting projected children) |
| `@opor/primitives/field` | The link between a Field and the control inside it: label, hint and error ids, invalid and required | `OporFieldPrimitive` (a control reads it with `inject(OporFieldPrimitive, { optional: true })`) |
| `@opor/primitives/i18n` | The library's own strings, declared per component | `OporI18n`, `provideOporI18n`, `oporDefineMessages` |
| `@opor/ui/internal` | TypeScript helpers only the UI needs (how a component looks or reads). Private: the components use it, apps must not (it changes in any release) | `oporHasContent`, `oporTextOf`, `oporCssLength`, `oporDescribeFilters` (harness errors), `oporHighlight`, `oporHighlightSql`, `oporHighlightShell`, `oporEscapeHtml`, `OporCodeLanguage`, `OPOR_FIELD_BUTTON_SIZE` (the button size that fits each field size), `OporIcon` (`svg[opor-icon]`: the check, X, warning and other icons components draw themselves) |
| `packages/ui/internal/scss` | Sass mixins shared by UI components, semantic tokens only. Compiled into each component, not shipped | `a11y.focus-ring`, `a11y.focus-ring-inset`, `a11y.visually-hidden`, `reset.native-control`, `motion.spinner`, `motion.icon-swap` |

The helpers of the first batch of components (Tooltip, IconButton, NavItem, Breadcrumb, Field, Input, Select,
RadioGroup, Option, Stepper) and those batch 2 needs are in their homes. Batch 2 builds on them:

| Component | Uses |
|---|---|
| Toast (service and Toaster) | `OporToastStack` (queue, timeouts, `pause`/`resume`, `act` for Undo; the Toaster registers itself), `oporShortcut(OPOR_FOCUS_ACTION_SHORTCUT, …)` to focus its action, its own exit list (two toasts can be on screen while one leaves, which `oporPresence` does not cover; `data-opor-leaving`), `oporOwnInModal` so an `aria-modal` dialog owns its region, the `toast` i18n group (`dismiss`, `actionHint`) |
| CodeBlock | `oporHighlight` and `OporCodeLanguage` (`@opor/ui/internal`), `oporCopied` and `OporAnnouncer` ("Copied"), `motion.icon-swap`, `oporDownloadText`, the `copy` i18n group (`copy`, `copied`, `download`), the `color.code.*` tokens on the `.k .f .s .v .c` spans |
| CopyInline | `oporCopied`, `OporAnnouncer`, `motion.icon-swap` and the `copy` i18n group |
| Toggle, Checkbox | `OporCheckedControl` and `oporFieldControl` |
| Segmented | `OporRovingChoice` with `orientation = 'horizontal'` and `oporFieldControl` (as OptionGroup does) |
| Side menu (Sidebar, NavGroup) | NavGroup provides `OPOR_NAV_GROUP` from `@opor/primitives/nav-item`, so its items collapse with it; Sidebar names its landmark (`oporLandmark`) |

A public type a component's API uses (`OporTone`, from `@opor/primitives/core`) is re-exported from that component's entry point,
so apps never import `@opor/ui/internal`. Shared helpers are added by whoever coordinates the work, not by a
component branch (see "Adding a component"):

| Helper | Goes to |
|---|---|
| `dialog`, `scroll-stop`, `replace-focus`, `section-level`, `chart` focus and point state | `@opor/primitives/core` |
| `chart` path maths (`ozLinePath`, series summary), `sheet` (bottom sheet look and drag) | `@opor/ui/internal` |
| `coerce` `flag` / `num` | Angular's `booleanAttribute` / `numberAttribute` directly |
| `types` `OzIcon` | Not ported: icons are projected (`[slot=icon-start]`), so no component takes an icon input |

### Fields and labels

A Field (`opor-field`) names and describes the control inside it through `@opor/primitives/field`. The control
provides `OPOR_FIELD_CONTROL` and says how it wants to be named:

- `for`: a `<label for>` on the control's id (Input, a Select on a native `<button>`). Clicking the label focuses the
  control.
- `labelledby`: the control points at the label with `aria-labelledby` (RadioGroup, OptionGroup, `opor-select`). The
  label is then a `<span>`; the Field focuses the control when it is clicked (`focus()` on `OporFieldControl`), as a
  `<label for>` would.
- `group`: the control names itself; the Field becomes a group named by its label.

Every field control calls `oporFieldControl` (`@opor/primitives/field`): the Field link, the id, the name, the
description, invalid and required, and a dev warning when nothing names it. Single-choice controls (Select, RadioGroup,
OptionGroup) share one naming contract: the Field's label, else `label` (aria-label) or `labelledBy` (ids; both may
change at run time). A static `aria-label` or `aria-labelledby` on the host still works. Their value, `compareWith`,
`disabled`, `chosen()` and the form plumbing come from `OporSingleChoice` (`@opor/primitives/core`), which marks the
control touched only when focus leaves it.

### Global CSS

The only global stylesheet is `@opor/tokens/tokens.css`: the CSS variables on `:root` / `[data-opor-theme]`. There is no
global component CSS: each component carries its styles (Emulated).

The CDK overlay structure needs no global CSS either: since CDK 19 the overlay container loads its own structural
styles the first time an overlay opens (Select, Tooltip…), so an app adds nothing, and neither does Storybook. Its
z-index (1000) sits in `@layer cdk-overlay`, so an app can raise or lower it with an ordinary rule.

### i18n

No translation library. Business copy comes in through inputs or projected content. The library's own strings
(accessible names, announcements) go through `@opor/primitives/i18n`, and each component declares its own, so no shared
file is edited per component:

- `packages/primitives/<name>/src/messages.ts` augments `OporMessages` with the component's group
  (`declare module '@opor/primitives/i18n'`) and registers its English and Spanish strings with
  `oporDefineMessages('<name>', { en, es })`. The primitive imports the constant it returns, so the registration is
  never tree-shaken. See `packages/primitives/button/src/messages.ts`.
- `OporI18n` (root service): `locale` (a writable signal; it starts from `provideOporI18n`, else the document's `lang`,
  else `LOCALE_ID`, else English), `lang` (the language the strings are really in), `langAttribute` (that language,
  only when it differs from the document's: bind it as `[attr.lang]` on hidden text) and `messages` (computed).
- `provideOporI18n({ locale, dictionaries })`: the starting language and extra or changed dictionaries. A missing or
  undefined key falls back to English; `es-MX` falls back to `es`. Use it in `bootstrapApplication`, or in a
  component's `providers` for a subtree in another language.
- Announcements (a state that changes without moving focus: "Working…", "Done") go through `OporAnnouncer`, one polite
  live region with its own `lang`. Never put that text inside the control: it would change its accessible name.
- Every primitive that draws library text exposes `langAttribute` (never `lang`), and the UI binds it wherever that
  text is drawn: a button's name, a label, hidden text. An `aria-label` cannot carry `lang`: when the library's name
  of a landmark is in another language than the page, the UI names it with a hidden element in that language
  (`aria-labelledby`), as Sidebar does with "Main". A Field label from the library takes `labelLang`.
- Any component with text of its own (a name, a status, a hint) has a primitive, because its strings live in that
  primitive's `messages.ts`.

```ts
bootstrapApplication(App, { providers: [provideOporI18n({ locale: 'es', dictionaries: { fr: { button: { loading: 'En cours…' } } } })] });
inject(OporI18n).locale.set('fr');
```

### Tokens

- Sources in DTCG (`$value`, `$type`), in `packages/tokens/src`, built with Style Dictionary 4. Never edit the output and
  never write a raw value in a component: add a token.
- Primitive layer (`src/primitive`, paths under `primitive.`): raw values. Not emitted as CSS variables, so components
  cannot reach them.
- Semantic layer (`src/semantic`): the roles components use (`color.text`, `color.accent.hover`, `size.control.md`,
  `focus.ring.width`). Emitted as `--opor-*`; a trailing `default` is dropped (`color.text.default` is
  `--opor-color-text`). A reference between semantic tokens stays a `var()`.
- Themes: light on `:root` and `[data-opor-theme="light"]`; `src/themes/dark/*.json` override semantic tokens on
  `[data-opor-theme="dark"]`, which repeats the full set so a dark subtree works too. The build fails on a dark token
  that light does not have.
- A component's own tokens are named by kind: colours under `color.<name>.*` (in `color.json`), sizes under
  `size.<name>.*` (in `size.json`), anything else (a duration, a shadow, a z-index) under `<name>.*` in
  `src/semantic/<name>.json`; dark overrides mirror the same file in `src/themes/dark`. So `size.nav-item.indent`, not
  `nav-item.indent`; a done step uses the shared `color.success.bg` and `color.success.text`, not stepper tokens. Style
  Dictionary fails the build on a collision, so two components cannot overwrite each other's tokens.
- Sizes: controls are 24, 28, 32 (default) and 36px (`size.control.*`). Fields (`size.field.xs|sm|md|lg`) are 24, 28, 32 and 36px, on
  the same scale as buttons, so a field and its button line up; the previous version's 34px fields are not
  kept. IconButton has its own square scale (`size.icon-button.xs|sm|md|lg` = 18, 24, 28, 32px, with icons of 12, 14,
  16, 18px): one step below the button of the same name, as in the previous library.
- Batch 2 tokens:

  | Token | Use |
  |---|---|
  | `color.inverse.text`, `color.inverse.text-muted`, `color.inverse.control-hover`, `color.inverse.control-active`, `color.focus.ring-inverse` | Controls on a dark surface (CodeBlock, Toast): Button and IconButton with `surface="inverse"` |
  | `color.code.*` | CodeBlock's surface and syntax colours |
  | `color.toast.*` | Toast's surface and tone icons |
  | `color.segmented.*`, `size.segmented.xs\|sm\|md\|lg` | Segmented's track, pill (`pill-edge`) and heights |
  | `size.sidebar.width` | Sidebar's width (200px) |
  | `color.nav-group.*` | NavGroup's separator (`border.subtle`) and heading |
  | `color.health-light.*` | HealthLight's edge and off state (`border.heavy`) |
  | `motion.duration.pulse`, `opacity.pulse` | The pulse of a live status (1400ms, down to 0.3) |
  | `motion.swap-scale` | How small an icon gets while it swaps (`motion.icon-swap`) |

## Adding a component

A checklist for converting one component. Each component lives in its own folders, so several people (or agents) can
work in parallel without touching the same files.

1. Work in your own git worktree and branch, cut from `main`, one per component:
   `git worktree add ../opor-<name> -b opor-<name> main`. Rebase on `main` before you hand it in.
2. Start from the component's reference (design and behaviour) and check which shared helpers and tokens it can reuse.
3. Primitive, if it has behaviour (keyboard, focus, ARIA, state): `packages/primitives/<name>/`
   - `ng-package.json` (copy Button's), `src/index.ts`, `src/<name>.ts` with `Opor<Name>Primitive`, `src/<name>.spec.ts`
     (behaviour and axe), and `src/messages.ts` if it has strings of its own (see "i18n").
4. UI component: `packages/ui/<name>/`
   - `ng-package.json`, `src/index.ts`, `src/<name>.ts` (`Opor<Name>`, `hostDirectives` with the primitive),
     `src/<name>.scss` (semantic tokens, `:host(.opor-<name>…)`), `src/<name>.spec.ts` (through the harness),
     `src/<name>.stories.ts` (title `Opor UI/<Section>/<Name>`).
   - `testing/ng-package.json`, `testing/src/index.ts`, `testing/src/<name>.ts` with `Opor<Name>Harness`.
5. Map the API to the rules above (sizes, `is`/`has` booleans, union types, `[slot=…]`, `data-opor-own`) and list every
   change of name or behaviour in the commit body.
6. New tokens go in a new `packages/tokens/src/semantic/<name>.json` (and `themes/dark/<name>.json`), named by kind as
   in "Tokens": the path decides, not the file, so your file may hold `color.<name>.*` and `size.<name>.*` (Style
   Dictionary merges the files and fails on a collision). Check first, most are already there:
   - first batch: `tooltip.*`, `size.stepper.*`, `size.indicator.*`, `size.dot.*`, `size.field.*`, `size.icon-button.*`,
     `size.nav-item.*`, `color.surface.selected`, `color.focus.halo`;
   - batch 2: tone washes `color.{success,warning,error,info}.bg-tint`, `color.ai.text`, `color.neutral.{text,bg-tint,dot}`,
     dots `color.status.{ok,warn,idle,error,info,ai}`, `color.health-light.*` and `size.health-light.*`,
     `color.card.*` (with `shadow.card` and `radius.card`), `color.callout.*` and `callout.mix.*`, `color.toast.*` (with
     `z-index.toast`), `color.code.*`, `color.toggle.*` and `size.toggle.*`, `color.checkbox.*` and `size.checkbox.*`,
     `color.segmented.*` and `size.segmented.*`.
7. Add the component to the README and CONVENTIONS tables if it introduces a new pattern.
8. Check: `pnpm nx run-many -t lint stylelint typecheck test build -p tokens primitives ui`,
   `pnpm nx a11y-storybook ui` (builds Storybook and runs axe in light and dark, with Bootstrap on and off), and open the
   story yourself in both themes with Bootstrap on and off.
9. Commit with Conventional Commits: `feat(primitives): …`, `feat(ui): …`, `feat(tokens): …`.

### Files a component branch may touch

Only these, so branches merge without conflicts:

| Path | How |
|---|---|
| `packages/primitives/<name>/**` | New, yours |
| `packages/ui/<name>/**` | New, yours |
| `packages/tokens/src/semantic/<name>.json`, `packages/tokens/src/themes/dark/<name>.json` | New, yours |

Everything else is shared and changes only on `main`, through whoever coordinates: `packages/primitives/core/**`,
`packages/primitives/i18n/**`, `packages/ui/internal/**`, existing token files, `package.json`, `pnpm-lock.yaml`,
`nx.json`, the tsconfigs, the ESLint, stylelint, Jest, commitlint and Storybook configs, `CONVENTIONS.md` and
`README.md`. If a component needs a change there (a new helper, a token in an existing file, a dependency), ask for it
instead of making it in the branch.

No central file needs editing to add a component: tsconfig paths are wildcards (`@opor/primitives/*`, `@opor/ui/*`),
ng-packagr finds each entry point by its `ng-package.json`, Jest and Storybook find specs and stories by glob, each
component declares its own strings and tokens in its own files, and there is no barrel.
