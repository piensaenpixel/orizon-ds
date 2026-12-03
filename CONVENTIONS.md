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
- No aliases (`input('', { alias })`): ESLint's `no-input-rename` is on. The one exception is an alias equal to the
  directive's attribute selector (`[oporSectionLevel]` takes `oporSectionLevel`), so the attribute that applies the
  directive also carries its value; the rule allows that case.
- Two-way values (`[(isChecked)]`, `[(value)]`, `[(isShown)]`, `[(isOpen)]`) are an `input()`, an `output()` named
  `<input>Change` and a `linkedSignal` that follows the input and holds what is on screen. Only the person emits the
  output, explicitly, in the method that changes the state; a value bound to the input or written by a form
  (`writeValue`) updates the `linkedSignal` without emitting. Never `model()`: after a form writes a value the model
  keeps the old one, and when the person changes it back to that old value nothing is emitted. A boolean two-way input
  takes `booleanAttribute`, so `<opor-password isShown>` starts it shown. The on/off controls take this from
  `OporCheckedControl` (`isChecked`) and the one-of-several ones from `OporSingleChoice` (`value`); any other
  component writes it with `oporTwoWay(input, output)` from `@opor/primitives/core`.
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
  **intent**: Callout's `info | warning | success | danger`. A **value** (a number, a delta, a comparison) takes
  `OporValueTone` (`green | amber | red | neutral`) with `toneLabel`, the meaning in words. A tone outside the set
  warns in development (`oporWarnUnknownTone`), never falls back silently.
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
| `@opor/primitives/core` | Behaviour shared by primitives and UI: ids, focus, keyboard, overlays, layers, motion timing, forms, announcements, dev warnings | `OporIdGenerator`, `oporId`, `oporFocusables`, `oporFocus`, `oporTabOut`, `oporNextIndex`, `oporDevWarn`, `OporAnnouncer`, `OporOverlay`, `oporConnectedPositions`, `oporAnchored`, `oporTrigger`, `oporLayer`, `oporExit`, `oporPresence`, `oporReducedMotion`, `OporCheckedControl` (on/off controls: Toggle, Checkbox), `OporSingleChoice` (one value out of several: Select, RadioGroup), `OporRovingChoice` (a radio group of buttons with a roving Tab stop: OptionGroup, Segmented), `OporPausableTimer`, `oporShortcut` and `OPOR_FOCUS_ACTION_SHORTCUT` (Alt+Shift+T), `OporToastStack` (the toast queue: one at a time, timeouts, pause, Undo), `OporClipboard` and `oporCopied` (copy and the "Copied" state, strings in the `copy` i18n group), `oporDownloadText`, `oporLandmark`, `oporOwnInModal`, `oporOptionItems`, `OPOR_FIELD_CONTROL`, `oporIdList`, `oporOptionalBoolean`, `oporOptionalNumber`, `oporSame`, `OporTone` and `OPOR_TONES` (the tone family of Badge, Status and Toast), `oporWarnUnknownTone` (dev warning for a tone outside a component's set), `oporBlockWhileInactive` (stops clicks on a disabled-but-focusable control), `oporInDocumentOrder` and `oporHasCount` (ordering and counting projected children), and for batch 3 (see "Batch 3"): `oporDialog`, `oporIsSheet` and `oporSheetDrag`, `oporReplaceFocus`, `oporScrollStop`, `OPOR_SECTION_LEVEL` / `oporSectionLevel` / `[oporSectionLevel]`, `OporTypeahead`, `oporRovingFocus`, `oporTwoWay`, `OporOpenState`, `oporFormat` and `oporPlural`, the `overlay` and `search` i18n groups, and for batch 4 (see "Batch 4"):
`oporLinePath`, `oporSeriesTrend`, `oporSeriesSummary`, `oporChartPoint` and `[oporChartFocus]`, `oporFormatNumber`,
`oporFormatDate`, `oporLocaleFormat`, `oporResize`, `oporIsCut`, `OporValueTone`, the `chart` i18n group, and after
its merge `oporChartScale` and `oporScaleY`, `oporValueFormatter`, `oporWarnToneWithoutLabel`, `OPOR_ANNOUNCE_DELAY_MS`
and `OPOR_ANNOUNCE_HOLD_MS` |
| `@opor/primitives/field` | The link between a Field and the control inside it: label, hint and error ids, invalid and required | `OporFieldPrimitive` (a control reads it with `inject(OporFieldPrimitive, { optional: true })`) |
| `@opor/primitives/i18n` | The library's own strings, declared per component | `OporI18n`, `provideOporI18n`, `oporDefineMessages` |
| `@opor/ui/internal` | TypeScript helpers only the UI needs (how a component looks or reads). Private: the components use it, apps must not (it changes in any release) | `oporHasContent`, `oporTextOf`, `oporCssLength`, `oporDescribeFilters` (harness errors), `oporHighlight`, `oporHighlightSql`, `oporHighlightShell`, `oporEscapeHtml`, `OporCodeLanguage`, `OPOR_FIELD_BUTTON_SIZE` (the button size that fits each field size), `OporIcon` (`svg[opor-icon]`: `check`, `dash`, `x`, `warning`, `info`, `alert-circle`, `circle-check`, `circle-x`, `octagon-alert`, `copy`, `download`, `chevron-down`, `chevron-right`, `search`, `external-link`, `loader`, `pencil`, `upload`, `arrow-up`, `sparkles`) |
| `packages/ui/internal/scss` | Sass mixins shared by UI components, semantic tokens only. Compiled into each component, not shipped | `a11y.focus-ring`, `a11y.focus-ring-inset`, `a11y.visually-hidden`, `reset.native-control`, `motion.spinner`, `motion.icon-swap`, `overlay.layer`, `overlay.row`, `overlay.scrim`, `overlay.dialog-pane`, `overlay.dialog-surface`, `overlay.sheet`, `field.*` (with `field.error` and `field.focus($extra)`), `checkbox.*`, `surface.card`, `kpi.figure`, `kpi.tone-text`, `chart.*` (`_chart.scss`: the tooltip, the keyboard layer and the plot parts of MetricCard, TimelineChart and Histogram) |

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
| `dialog`, `scroll-stop`, `replace-focus`, `section-level`, `sheet` | Done: `@opor/primitives/core` (the sheet's look is `overlay.sheet`) |
| `chart` focus and point state, path maths and series summary | Done: `@opor/primitives/core` (`oporChartPoint`, `[oporChartFocus]`, `oporLinePath`, `oporSeriesSummary`); the summary's strings are the `chart` i18n group |
| `benchmark` (`ozPeerDelta`, `OZ_PEERS_LABEL`, `ozBenchLabel`) | Group A's `@opor/primitives/benchmark` (its verdicts are its own strings; "Peers avg" is `chart.peersAvg`) |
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
global component CSS: each component carries its styles (Emulated). The one exception is what the CDK creates outside
any component for a modal surface, the backdrop (`.opor-scrim`) and the pane (`.opor-dialog-pane`): the components
that open one include `overlay.scrim` and `overlay.dialog-pane`, which write those rules unscoped (`::ng-deep`), so
they load with the component and need nothing from the app.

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

## Batch 3

Three groups convert in parallel, each in its own worktree and folders:

| Group | Components |
|---|---|
| A, overlays | Modal (with its settings nav, `OporModalNav`), SidePanel, CommandPalette, and in the end Kbd and ProgressBar/Meter (A needed Kbd first, so it built it, and took Progress with it) |
| B, menus and selection | Menu (Trigger, Item, Group, Label, Separator, Grid), Popover, PopoverTrigger, Toggletip, PresetSelect, MultiSelect, SearchInput, SearchTrigger |
| C, content | Tabs and TabPanel, Chip, ChipCheck, ChipGroup, ChipTag, Table (Cell, Sub, Empty), EmptyState, CollapsibleSection, SectionTitle, TextLink, Avatar and UserItem |

### APIs that cross groups

- Open state: `isOpen` (`booleanAttribute`) + `isOpenChange`, written with `oporTwoWay` (Modal, SidePanel,
  CommandPalette, Menu, Popover, Toggletip, Select, and the lists of PresetSelect and MultiSelect). Select's old
  `closed` output is deprecated. A disclosure that folds
  content in the page (CollapsibleSection) says `isExpanded` + `isExpandedChange` instead. Escape, the backdrop, a click outside, Tab out and a pick emit `isOpenChange(false)`; binding the
  input never emits. There is no separate `(closed)` output: `isOpenChange` is the one event.
- Every layer that opens implements `OporOpenState` (`isShown()` and `panelId`), so a trigger points at it without
  importing it (the UI components implement it themselves; a primitive exposes it as `.target`): `<button opor-search-trigger [controls]="palette">`. The trigger binds `aria-expanded`, and
  `aria-controls` while open. Menu and Popover triggers use `oporTrigger` with `OporTriggerTarget` (`show()`,
  `close(restoreFocus)`, `trigger`).
- Placement of an anchored layer: `side` (`OporSide`: `top | bottom | start | end`, `bottom` by default) and `align`
  (`OporAlign`: `start | center | end`, `start` by default), as Tooltip. No `placement` string.
- Size: `size` is `sm | md | lg` where a surface has sizes (Modal `md` 560px and `lg` wide; SidePanel `md` and `lg`),
  as a local union type. Width in px is never an input.
- SidePanel side: `side` is `start | end` (`end` by default), following the reading direction.
- Titles of surfaces: `title` (string) names the dialog (`aria-labelledby` to the heading, an `h2`); `description`
  (string) describes it (`aria-describedby`). A dialog with no visible title takes `label` (`aria-label`). The surface
  provides `OPOR_SECTION_LEVEL` 3 to what is inside.
- Headings: a component whose title is a string (Card, CodeBlock, Popover, the surfaces) renders a real `h2`–`h6`
  through an `@switch` on the level; one that projects its title (SectionTitle, CollapsibleSection) keeps
  `role="heading"` with `aria-level`. Levels are clamped 2 to 6 with `oporClampLevel`. A Card provides
  `OPOR_SECTION_LEVEL` one below its own title, so a SectionTitle inside it follows; a section with nothing around it
  is an `h2`.
- Close button: an IconButton named with `messages()[OPOR_OVERLAY_MESSAGES].close`, with `data-opor-own`; `hasClose`
  (default true) hides it. On a surface (Modal, SidePanel) it is `md` with a tooltip; in a small layer (Popover,
  Callout, Toast) it is `sm` without one. ChipTag's 16px remove button is the one exception to those sizes.
- Modals make the rest of the page `inert` (`oporInertBackground`), besides the CDK's `aria-hidden`. The toast region
  sits at the end of `body`, after the overlay container, so it stays out of the inert part; in a modal its
  Alt+Shift+T shortcut and hint are off.
- A list inside a layer that highlights with `aria-activedescendant` (CommandPalette, the Select lists) marks the row
  `data-active`; a menu that moves focus uses `:focus-visible`. Both draw the row with `overlay.row`.
- Search: the strings come from `OPOR_SEARCH_MESSAGES` (`label`, `labelFor`, `placeholder`, `clear`, `noResults`,
  `noMatches`, result counts through `oporPlural`), and result counts are announced with `oporAnnounceCount`.
- Names of state, one word each: `isShown` is a layer that is rendered (Menu, Popover, Toggletip, the lists, the
  Tooltip trigger, CollapsibleSection's content); `current` is the value of a two-way binding inside a component
  (NavGroup); `target` is the `OporOpenState` a primitive exposes. Password keeps `shown` for its visible text,
  because `current` is already its value.
- Disabled: Chip, ChipCheck, ChipTag and SearchTrigger take `disabled` and use `opacity.disabled-control`, like the
  other controls; a disabled SearchTrigger also drops its shortcut.
- Menu: MenuLabel is decorative only (`aria-hidden`; name a group with MenuGroup's `label`). A grid menu
  (`columns`) moves with the four arrows over rows and columns, Home and End go to the first and last item, and it
  stays a `menu` of `menuitem`s (not a `grid`), so a screen reader reads it as a menu. The current item has medium
  weight and a check at the end.
- SearchTrigger's sizes are its own (`sm`, `md`), not field sizes: it is a button that looks like a field.

### Which components get a primitive

A primitive for anything with behaviour, ARIA state or strings of its own; UI only for static layout.

| Primitive (`packages/primitives/<name>`) | UI only |
|---|---|
| A: `modal` (and its nav), `side-panel`, `command-palette` | |
| B: `menu` (menu, trigger, item, group), `popover` (popover, trigger, toggletip), `preset-select`, `multi-select`, `search-input`, `search-trigger` | B: Menu label and separator, Kbd (no strings: the key text is the consumer's) |
| C: `tabs` (tabs, tab panel), `chip` (removable chip, chip check on `OporCheckedControl`, chip group), `collapsible-section`, `section-title` (heading level), `table` (scroll stop and its name), `text-link` (the hidden "opens in a new tab"), `progress` (progressbar and meter, value text) | C: ChipTag, Table cell, sub and empty row, EmptyState, Avatar, UserItem |

### What each component uses

| Component | Helpers | Tokens and mixins |
|---|---|---|
| Modal, SidePanel | `oporDialog` (focus, Escape, backdrop, aria-modal, scroll lock, stacking), `oporTwoWay`, `oporIsSheet` and `oporSheetDrag` (bottom sheet on a phone), `oporScrollStop` (the body takes a Tab stop when it scrolls with nothing focusable), `OPOR_SECTION_LEVEL` (3), `OPOR_OVERLAY_MESSAGES` | `overlay.scrim`, `overlay.dialog-pane`, `overlay.dialog-surface` (Modal), `overlay.sheet`, `color.overlay.dialog`, `overlay.shadow.dialog` / `.panel`, `overlay.radius.dialog`, `color.overlay.divider` |
| CommandPalette | `oporDialog`, `oporTwoWay`, `OporAnnouncer` with `oporPlural` for the count, `OPOR_SEARCH_MESSAGES`, `OporOpenState` | `overlay.scrim('default')`, `overlay.dialog-pane`, `overlay.dialog-surface`, `overlay.row`, `color.overlay.row-hover`, Kbd from group B |
| Menu | `oporAnchored`, `oporTrigger`, `oporRovingFocus` with an `OporTypeahead` (and `columns` for the grid), `oporTabOut`, `oporOwnInModal` inside a dialog | `overlay.layer`, `overlay.row` with `:focus-visible`, `color.overlay.divider` |
| Popover, Toggletip | `oporAnchored`, `oporTrigger`, `oporTabOut`, `oporOwnInModal`, `OPOR_OVERLAY_MESSAGES` | `overlay.layer` |
| PresetSelect, MultiSelect | `oporLayer`, `OporTypeahead`, `OporSingleChoice` (PresetSelect), `oporOwnInModal`, `oporFieldControl`, `OPOR_SEARCH_MESSAGES` for the filter | `overlay.layer`, `overlay.row`, `chevron-down` and `search` icons |
| SearchInput, SearchTrigger | `oporShortcut` (SearchTrigger's key), `OporOpenState` (SearchTrigger), `OPOR_SEARCH_MESSAGES` | `search` and `x` icons |
| Tabs | `oporRovingFocus` (`horizontal`), `oporReplaceFocus` (the panel), `oporTwoWay` (`value`) | own `tabs.json` |
| Chip, ChipGroup | `OporCheckedControl` (ChipCheck), `oporRovingFocus` (a group of chips), `oporTwoWay` | own `chip.json`, `x` icon |
| CollapsibleSection, SectionTitle | `oporTwoWay` (`isExpanded`), `oporSectionLevel` | `chevron-right` icon (mirrored in RTL) |
| Table | `oporScrollStop` (`always`: it scrolls sideways with controls inside) | `table.json` (already Table's: group C may add to it) |
| ProgressBar, Meter | `oporFormat` for the value text | own `progress.json` |

### The shared helpers' API

All in `@opor/primitives/core` unless said. "Injection context": call it in a constructor or field initialiser.

| Helper | API |
|---|---|
| `oporDialog({ dismiss })` | Injection context. Returns `{ attached, leaving, open(template, config), close(exitMs?), ref(), container(), updatePosition(position, size?) }`. `config`: `ariaLabelledBy`, `ariaLabel`, `id`, `position`, `panelClass`, `backdropClass`, `width`, `height`, `maxWidth`. `dismiss` runs on Escape, the backdrop or a CDK close; the component then sets its state and calls `close()`. Render the surface with `data-opor-leaving` and `inert` while `leaving()`. Constants: `OPOR_SCRIM_CLASS`, `OPOR_DIALOG_PANE_CLASS`, `OPOR_DIALOG_TITLE_ATTRIBUTE` (`data-opor-dialog-title`, the fallback focus target) |
| `oporIsSheet()` | Injection context. A signal: true at 640px or less (`OPOR_SHEET_QUERY`), when SidePanel and the settings Modal are bottom sheets |
| `oporSheetDrag(node, onClose, isSheet)` | Swipe down to close a sheet: drags from `[data-opor-sheet-handle]`, or from `[data-opor-sheet-body]` scrolled to the top; marks `data-opor-dragging`. Returns the cleanup |
| `oporScrollStop(el, { always? })` | Injection context. A signal: the element scrolls and should take a Tab stop (tabindex 0 and a name); `always` also when it holds controls |
| `oporReplaceFocus(key, box)` | Injection context. When `key()` changes and the focused control inside `box()` is gone, focus goes to the first control of the new content, else the box. Returns a signal: the key has changed at least once |
| `OPOR_SECTION_LEVEL`, `oporSectionLevel(own)`, `[oporSectionLevel]` (`OporSectionLevelPrimitive`) | A surface provides the heading level of its sections (Modal and SidePanel: 3); `oporSectionLevel(() => this.level())` resolves own, else surface, else 5, clamped 2 to 6 |
| `new OporTypeahead()` | `next(key, labels, from, isEnabled?)` returns the index to move to or -1; `isTyping()` (a Space then extends the prefix); `reset()`. `oporIsTypeaheadKey(event)`, `OPOR_TYPEAHEAD_MS` (500) |
| `oporRovingFocus(event, items, { orientation?, columns?, rtl?, typeahead? })` | In `(keydown)`: arrows (wrapping), Home and End, a grid by `columns`, letters with the typeahead. Moves focus, never selects; disabled items stay reachable. Returns true when it handled the key |
| `oporTwoWay(input, output, equal?)` | `{ value, set(v), write(v) }`: `value` follows the input; `set` updates and emits only on a change (by `equal`, `Object.is` by default; arrays compare item by item with `oporSame`); `write` updates without emitting (a form writing the value) |
| `OporOpenState` | `{ isShown: Signal<boolean>; panelId: string }`. `OporTriggerTarget` adds `trigger`, `show()` and `close(restoreFocus?)` for `oporTrigger` |
| `oporAnchored`, `oporLayer`, `oporTrigger`, `oporTabOut`, `oporOwnInModal`, `oporPresence`, `oporExit` | Unchanged from batch 1 (see their doc comments); `oporAnchored`'s `open` is the `value` of `oporTwoWay`, and `oporAnchored({ ownInModal: true })` adds the panel to an open modal's `aria-owns` (Menu, Popover, MultiSelect) |
| `oporInertBackground()` | Injection context. While a modal is open, every sibling of the overlay container except the toast region is `inert`; restored on close |
| `oporAnnounceCount({ count, query, isShown?, when?, from? })` | Injection context. Announces the result count (`oporPlural` with the search strings) after `OPOR_ANNOUNCE_COUNT_MS` of quiet typing, only while shown |
| `oporClampLevel(level)` | Clamps a heading level to 2–6. `oporSectionLevel` uses it |
| Dialog surface | `oporDialog` and its surface (title, `ariaDescribedBy`, `target`) live in core and are shared by Modal, SidePanel and CommandPalette |
| `oporFormat(template, values)`, `oporPlural(count, one, other, lang?)` | Fill `{name}` placeholders; pick singular or plural and fill `{count}` |
| `OPOR_OVERLAY_MESSAGES` (`close`), `OPOR_SEARCH_MESSAGES` (`label`, `placeholder`, `clear`, `noResults`, `resultsOne`, `resultsOther`) | Read as `i18n.messages()[OPOR_SEARCH_MESSAGES]`; a component's other strings go in its own `messages.ts` |
| `overlay.*` mixins (`packages/ui/internal/scss/_overlay.scss`) | `layer($selector)`, `row($selector, $active)`, `scrim($strength)`, `dialog-pane`, `dialog-surface($selector)`, `sheet($selector)` |
| `field.*` mixins (`_field.scss`) | `size($size)`, `sizes($host)`, `edge`, `focus`, `invalid`: the one field box of Input, Select, MultiSelect, SearchInput and PresetSelect's free field (`input[opor-input]`). Input `variant="inline"` drops the edge until hover or focus |
| `checkbox.*` mixins (`_checkbox.scss`) | `box`, `box-on`: the one check box of Checkbox, ChipCheck and MultiSelect's rows |
| `oporHarnessLabel(root, el)` (`@opor/ui/internal`) | A harness reads an element's accessible name: `aria-label`, else the text of its `aria-labelledby` ids |
| Templates | Table and CommandPalette use Angular's `NgTemplateOutlet`; `@angular/common` is a peer dependency of `@opor/ui` |

### Harness vocabulary for overlays

- An anchored layer's harness hosts on its trigger (`OporMenuHarness`, `OporPopoverHarness`) and finds the panel by the
  trigger's `aria-controls` with `documentRootLocatorFactory()`, because the panel renders at the end of the page.
- A modal surface's harness hosts on the component (`opor-modal`, `opor-side-panel`, `opor-command-palette`) and finds
  the CDK container by the component's dialog id, also from the document root.
- Methods: `open()` (anchored layers only: a surface is opened by the app, so its harness has none), `close()` (as the
  person would: the close button, else Escape), `isOpen()`, `getTitle()` for surfaces (`string | null`),
  `isTriggerFocused()` and `getPanelLabel()` for anchored layers and lists, `getItems(filters)` (item harnesses, filtered by `text` and `disabled`) and `select(filters)` (clicks the
  first match; throws with `oporDescribeFilters` when none matches) for menus and lists, `search(text)` for anything
  with a filter, and `pressEscape()` only where Escape does something other than close.

### Pending and notes

- Meter has not been checked with NVDA yet (how it reads the value and the low/high bands); nor has a toast shown over
  an open Modal been checked with a screen reader.
- NavItem needs a horizontal variant for the mobile sheet of the settings Modal (today the nav stacks).
- The empty state inside layers (Menu, the Select lists, CommandPalette, MultiSelect's filter) is drawn by each
  component; it should become one shared row.
- Batch 3 tokens, besides the shared overlay ones: one file per component (`kbd`, `menu`, `popover`, `modal`,
  `side-panel`, `command-palette`, `multi-select`, `search-trigger`, `tabs`, `chip`, `table`, `empty-state`,
  `section-title`, `text-link`, `avatar`, `progress`), named by kind as in "Tokens". i18n groups are named in
  kebab-case after the component (`command-palette`, `preset-select`, `multi-select`).

## Batch 4

The last batch. Three groups convert in parallel, each in its own worktree and folders:

| Group | Components | Legacy |
|---|---|---|
| A, charts | LineArea, SeriesTable, ChartLegend, BarTrend, the benchmark family (BenchmarkRule, BenchmarkKey, PeerNote, PeerCompare, the peer delta), MetricCard, TimelineChart, Histogram | `lib/chart/*`, `primitives/src/_chart.scss` (`lib/core/chart.ts` is already in core) |
| B, data and settings | Stat and StatGroup; ListRow, ListRows and TemplateCard; SettingGroup, SettingRow, SettingBlock and SettingBar; InlineEdit | `lib/stat`, `lib/rows`, `lib/setting`, `lib/inline-edit` and their `_*.scss` |
| C, conversation and forms | ChatLog and ChatMessage, AiPrompt, DropZone, ResultSwap, PanelFoot and FootForm, CheckIcon | `lib/chat`, `lib/ai-prompt`, `lib/drop-zone`, `lib/panel-foot`, `lib/check-icon` and their `_*.scss` |

CheckIcon moved from B to C: its only user in the batch is DropZone (C), so the move takes away the one import that
crossed groups.

### APIs that cross groups

- **The tone of a value**: `tone` (`OporValueTone`: `green | amber | red | neutral`, `neutral` by default) and
  `toneLabel`, the meaning in words, read after the value in a hidden span ("needs attention"). Stat takes `tone`;
  MetricCard's delta takes `deltaTone` and `deltaToneLabel`; PeerCompare's verdict picks its own (green better, amber
  worse, neutral in line) and always says it in words. The colour goes on `data-tone` through `kpi.tone-text`.
- **A KPI number** is drawn with `kpi.figure` (`md` in a card: MetricCard, the Stat card; `sm` in a tile: the Stat
  tile). A component that is a card of its own (MetricCard, the Stat card) draws `surface.card`; it does not wrap an
  `opor-card`.
- **Numbers**: a value that arrives as a number is written with `format` (`OporChartFormat`, `(value) => string`),
  default `oporLocaleFormat().number`, so "1,234.5" follows the locale. Stat's `value` is `string | number`: a string
  is shown as it is, a number goes through `format`. Dates in a component's own text use `oporLocaleFormat().date`.
- **Slots** for what one group projects into another: Stat's `[slot=sub]` (legacy `ozStatSub`) takes a PeerCompare
  or a Status; SettingGroup's `[slot=actions]` (legacy `ozSettingAction`) a Badge or a Button; ListRow's
  `[slot=start]` and `[slot=end]` (legacy `ozRowStart`, `ozRowAction`) a status dot or a control. No group imports
  another's component.
- **Text boxes**: InlineEdit (B) and AiPrompt (C) share the field box instead of the legacy `_field.scss`.
  InlineEdit's editor is `input[opor-input] variant="bare"` (named by its `label`; it renames a heading, so it is not
  a form control). AiPrompt is a form control: it calls `oporFieldControl` and implements `ControlValueAccessor`, so a
  Field names and describes it, and its box draws `field.edge`, `field.focus` and `field.invalid`.
- **SettingRow names its control the way a Field does**: it provides `OporFieldPrimitive` (`@opor/primitives/field`)
  with its title as the label and its description as the hint, so any control that works in a Field (Input, Select,
  Toggle, Segmented) is named and described in a row with no DOM sniffing. `[(isChecked)]` on the row brings its own
  Toggle, as in legacy `[(checked)]`. Anything else (a Button, an InlineEdit, which is not a form control, or several
  controls) is not named by the title: the row is a `group` named by the title and described by the description, once;
  each control keeps its own name, and `titleId` is there to name one by the title. Legacy's `descriptionId` is gone: a
  control pointed at it read the description twice.
- **SettingRow's public names are `title` and `description`**, as SettingGroup's and the prototype's. They reach
  `OporFieldPrimitive`'s `label` and `hint` through `hostDirectives` aliases (`label: title`, `hint: description`): the
  one alias that is not a selector name (as Popover's and Menu's triggers), kept so a row and its group read the same. SettingGroup is a `region` only
  with `isRegion` (a heading already structures a settings Modal; six landmarks in one dialog are noise).
- **Live text**: a change said without moving focus goes through `OporAnnouncer` (DropZone's "Drop to add",
  ResultSwap's `announce`, AiPrompt's late error), never a live region of the component's own. ChatLog's `role="log"` is the
  exception: the log is the content. ResultSwap and PanelFoot move focus with `oporReplaceFocus`.
- **Running**: a spinner is `<svg opor-icon name="loader" class="spinner">` with `motion.spinner` (CheckIcon's
  `run`, AiPrompt's `loading`). AiPrompt takes `loading`, not legacy `busy`, as Button does.
- **Cut text**: a row or a label that may end in an ellipsis measures itself with `oporResize` and `oporIsCut` and
  shows its whole text in a Tooltip only while cut (ListRow's title and description, TimelineChart's flags).
- **Headings**: SettingGroup's title is a string, so it renders a real `h2`–`h6` from `oporSectionLevel` (h3 in a
  Modal or a SidePanel), as Card does. ChatMessage has no heading.
- **Rows**: ListRow's `selected` makes it a toggle (`aria-pressed`) and `current` marks where you are
  (`aria-current`); both draw a background, medium weight and a check at the end (before the chevron, whatever
  `hasChevron` says), as Menu marks its current item. Never a bar on the
  start side. Its sizes are `sm | md`.
- **Booleans** follow "Inputs": legacy `static`, `wrap`, `mono`, `big`, `area`, `smooth`, `details`, `card`,
  `decorative` become `isStatic`, `isWrapped`, `isMono`, `size="lg"` (MetricCard), `hasArea`, `isSmooth`,
  `hasDetails`, `hasCard`, `isDecorative`.

### Accessible charts

Every chart, sparklines included, follows these rules. Group A checks each one in a spec.

1. **A name.** The chart takes `label` (required; MetricCard uses its `title`), and the plot is an image named by it
   and its summary (`role="img"` and `aria-label`).
2. **A summary in words**: `oporSeriesSummary` (last value, lowest, highest, trend), plus the benchmark ("Peers avg 42
   ms") when there is one. A sparkline (`size="sm"`) has only its name: write the reading in `summary`.
3. **A table alternative**: every point (label, value and its note) in a visually hidden table whose caption is
   `chart.everyPoint`, so nothing depends on the tooltip. The host of the table is what is hidden (a table ignores a
   1px height).
4. **Keyboard**: a full chart has one Tab stop, `[oporChartFocus]` (a slider over the points: ← → Home End). The
   tooltip shows the same text as the slider's value text; Escape hides it (`oporChartPoint`).
5. **Never colour alone.** A colour that means something is also said in words: a threshold's bars read "over
   <label>" in the table, a highlighted bar "now", a peer verdict "better" or "worse", an event flag its label. Series
   are told apart by a legend and by shape (line or square key, dashed benchmark), not only by hue.
6. **Contrast**: lines, bars and reference lines reach 3:1 against the surface (`color.chart.*` says each ratio);
   context bars (`color.chart.neutral`) may not, because their values are in text. Reference lines run on a halo
   (`color.chart.halo`) so they stay 3:1 over bars.
7. **Forced colours**: bars, keys and the track take `CanvasText` (`forced-color-adjust: none`), the highlighted bar
   `Highlight`, and dashed lines `CanvasText`.
8. **Motion**: no animation of the data with `prefers-reduced-motion`.
9. **Legend**: decorative by default (`isDecorative`, hidden: the summary and the table name every series); a list
   when nothing else names the series.

### Which components get a primitive

| Primitive (`packages/primitives/<name>`) | UI only |
|---|---|
| A: `metric-card` ("View details: {title}"), `timeline-chart`, `histogram` (each holds its `oporChartPoint` and summary), `benchmark` (the peer delta and its verdicts, PeerCompare's spoken text) | A: LineArea, SeriesTable, ChartLegend, BarTrend (in `@opor/ui/chart`); BenchmarkRule, BenchmarkKey and PeerNote read the `chart` strings and live in `@opor/ui/benchmark` |
| B: `list-row` (row, rows and template card: link, button or toggle, dev warnings), `setting` (group heading level, row naming through `OporFieldPrimitive`), `inline-edit` (editing, Enter saves and Escape cancels, focus back on the Rename button, "Rename {label}" and the empty-name error) | B: Stat and StatGroup, SettingBlock, SettingBar |
| C: `chat` (the log and its scroll stop, "You" and "Assistant"), `ai-prompt` (field control, Enter to send, its strings), `drop-zone` (picker, drag and drop, "Drop to add"), `panel-foot` (ResultSwap and FootForm: focus and announcements) | C: CheckIcon, PanelFoot's layout |

### What each component uses

| Component | Helpers | Tokens and mixins |
|---|---|---|
| LineArea | `oporLinePath`, `oporId` (the gradient) | `series` → `color.chart.series-*` (`_series.scss`), `opacity.chart-area`, `size.chart.line` |
| SeriesTable | the `chart` strings (`everyPoint`) | `a11y.visually-hidden` on the host |
| ChartLegend, BarTrend | `oporValueFormatter` (BarTrend's values) | `size.chart.legend-key`, `color.chart.series-1`, `color.chart.series-soft`, `color.chart.axis-text` |
| MetricCard, TimelineChart, Histogram | `oporChartPoint` and `[oporChartFocus]`, `oporSeriesSummary`, `oporValueFormatter`, `oporBenchState`, `oporChartScale`, `oporResize` and `oporIsCut` (TimelineChart's flags), the `chart` strings | `surface.card` and `kpi.figure` (MetricCard), `kpi.tone-text` (its delta), `color.chart.*`, `size.chart.point`, `size.chart.gutter`, the tooltip's `color.tooltip.*`, `motion.duration.*` |
| Benchmark family | its own `benchmark` messages, the `chart` strings (`peersAvg`, `benchmark`, `comparedWith`, `youAndPeers`), IconButton with a tooltip for the Info button | `color.chart.benchmark`, `color.chart.benchmark-text`, `color.chart.halo`, `color.chart.track`, `color.chart.track-value`, `kpi.tone-text` |
| Stat, StatGroup | `oporValueFormatter` for a number value, `OporValueTone`, `oporWarnToneWithoutLabel` | `kpi.figure` (`md` card, `sm` tile), `kpi.tone-text`, `surface.card` (card) |
| ListRow, ListRows, TemplateCard | `oporResize` and `oporIsCut`, Tooltip, `oporDevWarn` | `chevron-right` and `check` icons, `color.surface.hover`, `color.surface.selected` |
| SettingGroup, SettingRow, SettingBlock, SettingBar | `oporSectionLevel` and `oporClampLevel`, `OporFieldPrimitive`, Toggle | `surface.card`, `color.card.divider` |
| InlineEdit | `oporSectionLevel` (its heading `level`), `oporId` (the error) | Input `variant="bare"`, IconButton with the `pencil` icon |
| ChatLog, ChatMessage | `oporScrollStop`, CodeBlock and CopyInline as content | own `chat.json`, `color.ai.*` for the agent's messages |
| AiPrompt | `oporFieldControl`, `OporAnnouncer` (an error that appears later) | `field.edge`, `field.focus`, `field.invalid`, `motion.spinner`, `loader`, `arrow-up` and `sparkles` icons, `color.ai.*` |
| DropZone | `oporId` (hint), `OporAnnouncer` | `upload` icon, `color.border.strong` (the dashed edge), `color.ai.*` while a file is over it |
| ResultSwap, PanelFoot, FootForm | `oporReplaceFocus`, `OporAnnouncer` | own `panel-foot.json` if any |
| CheckIcon | none (decorative unless `label`) | `check`, `x` and `loader` icons, `motion.spinner`, `color.status.*` |

### The shared helpers' API

| Helper | API |
|---|---|
| `oporLinePath(pts, smooth = true)` | The `d` of a line through `[x, y]` points: a monotone cubic that never overshoots, straight with fewer than three points or `smooth` false. Pure |
| `oporSeriesTrend(values)`, `oporSeriesSummary(points, messages, format = String)` | `'up' \| 'down' \| 'flat'` (flat within a tenth of the range); the series in words with `i18n.messages()[OPOR_CHART_MESSAGES]`, or `noData`. Pure |
| `oporChartPoint({ count, valueText, label })` | Injection context. `{ point, slider, show(i), enter(), leave(), keydown(e), focus(), blur() }`: `point()` is the index the tooltip shows; `slider()` the keyboard layer's attributes, null with no points |
| `[oporChartFocus]="cp"` (`OporChartFocusPrimitive`) | The keyboard layer: `role="slider"`, Tab stop, named "<label>: read each point", value text from `valueText`. Render it only while `cp.slider()`; the UI positions it over the plot and draws its focus ring |
| `oporFormatNumber(value, locale, options?)`, `oporFormatDate(value, locale, options?)` | `Intl` formatters, cached; an unknown locale falls back to English. Pure |
| `oporLocaleFormat()` | Injection context. `{ number(value, options?), date(value, options?) }` in `OporI18n.locale` (from `provideOporI18n`, the document's `lang` or `LOCALE_ID`); reads the signal on each call |
| `oporResize(targets, measure)`, `oporIsCut(el)` | Injection context. `measure` runs after render, on each resize of the elements `targets` returns and when a signal read in `targets` changes; nothing on the server. `oporIsCut`: scrollWidth beyond clientWidth by more than 1px |
| `OporValueTone`, `OPOR_VALUE_TONES` | `green \| amber \| red \| neutral` |
| `OPOR_CHART_MESSAGES` | `noData`, `summary`, `trendUp`, `trendDown`, `trendFlat`, `readPoints`, `everyPoint`, `peersAvg`, `benchmark`, `comparedWith`, `youAndPeers`, `peersValue` |
| `surface.card`, `kpi.figure($size)`, `kpi.tone-text($selector)` (`packages/ui/internal/scss`) | Card's surface with its forced-colours border; a KPI number in `md` or `sm`; the colour of `[data-tone]` |
| `oporChartScale(values, { fromZero? })`, `oporScaleY(value, scale, top, bottom)` | The y range of a chart (`OporChartScale`: `{ min, max }`). A line is padded by 8% of its range (or of its value, or 1) on both sides, with no forced zero, so 950–1000 is not flattened and negative values fit; bars (`fromZero`) include 0 with no padding; no data gives 0..1. `oporScaleY` maps a value to a y between `top` and `bottom`. Pure |
| `oporValueFormatter(format)` | Injection context. A signal: `format()` when given, else the locale's number (`oporLocaleFormat().number`). Every number a chart, Stat, SeriesTable, BarTrend or PeerCompare writes goes through it |
| `oporWarnToneWithoutLabel(name, tone, label, labelName = 'toneLabel')` | Injection context. Dev warning when a non-neutral tone has no words: Stat's `tone`, MetricCard's `deltaTone`, PeerCompare's note `tone` (Histogram warns on a threshold `tone` without `label` itself) |
| `oporBenchState(benchmark, format)` (`@opor/primitives/benchmark`) | Injection context. `{ bench, benchText, tip(), pointText(label, value, notes), summary(label, points) }`: the benchmark part of MetricCard, TimelineChart and Histogram, written once |
| `oporPeerDelta(value, peers, messages, { better, tolerance, unit, isAbsolute, isEmpty, number, lang })`, `oporPointText(label, value, bench, notes, messages, format)` | The comparison with peers (`{ verdict, pct, gap, tone: OporPeerTone, text }`, `OporPeerTone` = green, amber or neutral), and a point's spoken text ("Nov 3: 42 ms, peers 38 ms, Index added"). Pure |
| `OporAnnouncer` | A queue: each message waits `OPOR_ANNOUNCE_DELAY_MS` (100) and holds `OPOR_ANNOUNCE_HOLD_MS` (400) before the next. A message equal to one waiting, or to the one being written, is dropped; one already said is said again (a second failed send) |
| Button `isSilent`, AiPrompt `hasLiveLog` | `isSilent` stops a loading Button saying Working and Done (AiPrompt's send buttons: the prompt says its own status, and an error wins over Done). `hasLiveLog` stops AiPrompt saying Done when a ChatLog next to it already says the answer |
| `oporAcceptsFile(file, accept)` (`@opor/primitives/drop-zone`) | Whether a file matches an `accept` list (extension, MIME type, `type/*`). DropZone keeps only accepted files on a drop, only the first without `isMultiple`, and announces what it left out. Pure |
| `OPOR_CHAT_FOLLOW_PX` (`@opor/primitives/chat`) | 48: ChatLog follows new messages only while it is scrolled within this distance of the end |
| `data-opor-label`, `getLabel()` | A chart's host (MetricCard, TimelineChart, Histogram) and InlineEdit bind their exact `label` as `data-opor-label`; harnesses read it with `getLabel()` (`string \| null` in every harness) and filter `label` on it, so a label with commas matches |

There is no "Show as table" toggle: the table alternative is always in the page, hidden, and the keyboard layer reads
the same values. A page that wants a visible table renders a Table next to the chart.


### After the merge

What the coordination pass settled once the three groups were on `opor`:

- **Tokens by kind.** `semantic/chart.json` is gone; every token of the batch follows the naming rule:

  | Token | Use |
  |---|---|
  | `color.chart.*` | Series (`series-1`…`3`, `series-soft`), context bars (`neutral*`), `current`, `benchmark` and `benchmark-text`, `grid`, `axis`, `axis-text`, `cursor`, `point-fill`, `halo`, thresholds, PeerCompare's `track` and `track-value` |
  | `size.chart.point`, `.legend-key`, `.gutter`, `.line`, `.dash` | A point, a legend key, the gutter of a benchmark label, a series line (1.5px), the dash of a dashed line (3px) |
  | `opacity.chart-area` | The top of the gradient under a line (was `chart.area-opacity`) |
  | `color.chat.*`, `size.chat.dot`, `radius.chat-tail` | ChatMessage's bubbles and typing dots; the corner by the speaker (was `size.chat.tail`) |
  | `color.ai-prompt.*` | AiPrompt's edge and send buttons: `send*` for the `ai` variant, `send-default*` (inverse ink) for the default one |
  | `kpi.font-size-text` | A value in words in a Stat card (18px) |
  | `size.timeline-chart.*`, `size.peer-compare.*`, `size.setting.*`, `size.list-row.*` | Each component's own sizes. The flag max and the PeerCompare track are 220px and a settings field 240px, as the prototype (new primitives `dimension.55` and `dimension.60`) |

- **Series**: LineArea and ChartLegend take `series` (`OporChartSeries`: `1 | 2 | 3 | 'benchmark' | 'soft'`), never a
  CSS colour, so a line and its key always match.
- **APIs added after review**: TimelineChart flags with `isAction` are buttons that emit `eventClick`; SeriesTable's
  `summary` is read after its caption; BarTrend's `currentLabel` is said after the last value; Histogram's `tone` is
  `OporTone` with `neutral` the default; PeerCompare's `tone` and `toneLabel` colour and name its note; ListRow and TemplateCard take a
  Badge in `[slot=meta]`; InlineEdit's `level="auto"` takes the surface's level; `oporIsSheet()` is the one 640px
  query of SidePanel and the settings Modal.
- **InlineEdit** edits in Input `variant="bare"` (the wash in the text's own font). Its Rename button is "Rename:
  {label}", the label as written: the library never changes the case of a consumer's text (PeerCompare's group and
  Histogram's highlight label too). A blur that refuses a name says so and the name kept.
- **OporPlotHarness** lives in `@opor/ui/chart/testing`, beside the chart parts' harnesses: it reads the UI's own DOM
  (the plot, the keyboard layer, `data-opor-label`), and primitives have no `testing` entry. MetricCard's,
  TimelineChart's and Histogram's harnesses extend it.
- **PeerCompare** is not a Tab stop: its group is already in the hidden sentence. A sighted keyboard user does not get
  the group's tooltip; a page that needs it shows the group in a PeerNote.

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
     `color.segmented.*` and `size.segmented.*`;
   - batch 3: `color.overlay.{layer,dialog,row-hover,divider}`, `size.overlay.row`, `overlay.shadow.{layer,dialog,panel}`,
     `overlay.radius.{layer,dialog,row}`, `z-index.overlay`, and the scrims `color.scrim` and `color.scrim.strong`;
   - batch 4: `color.chart.*` (see "Batch 4"), `size.chart.{point,legend-key,gutter}`, `chart.area-opacity`,
     `chart.line-width`, and the KPI figure `kpi.*`.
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
