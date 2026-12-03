# Opor UI

The Opor component library for Angular, in an Nx workspace with three packages:

| Package | What it is |
|---|---|
| `@opor/tokens` | Design tokens in DTCG format, built with Style Dictionary into CSS variables (`--opor-*`), Sass and JSON |
| `@opor/primitives` | Headless directives (`[oporButtonPrimitive]`): state, keyboard, focus and ARIA, no styles |
| `@opor/ui` | Styled standalone components (`button[opor-button]`) built on the primitives, one entry point each |

How components are built, named and tested: [CONVENTIONS.md](CONVENTIONS.md).

Stack: Angular 22.2, TypeScript 6.0, Nx 24, pnpm, Jest 30, Storybook 10, SCSS.

> **Status.** Batches 1, 2 and 3 of the components are in place. The remaining components (charts, stats, rows,
> settings, chat, AI prompt, drop zone, panel foot, inline edit) arrive in a later release.

## Requirements

- Node.js 22 or later
- pnpm 11 (`corepack enable` picks the version in `package.json`)

## Install

```bash
pnpm install
```

## Build

```bash
pnpm nx run-many -t build -p tokens,primitives,ui
```

The packages land in `dist/packages/{tokens,primitives,ui}`, ready to publish (Angular Package Format for primitives
and ui). Until they are published, `npm pack` in each folder gives a tarball to install in an app.

## Test and lint

```bash
pnpm nx run-many -t test -p primitives,ui            # Jest
pnpm nx run-many -t typecheck -p primitives,ui       # TypeScript, specs included
pnpm nx run-many -t lint -p tokens,primitives,ui     # ESLint, module boundaries included
pnpm nx run-many -t stylelint -p tokens,primitives,ui
```

Commit messages follow Conventional Commits; `pnpm install` sets up a `commit-msg` hook that checks them.

## Storybook

```bash
pnpm nx storybook ui          # dev server on http://localhost:4400
pnpm nx build-storybook ui    # static build in dist/storybook/ui
pnpm nx a11y-storybook ui     # builds it and runs axe on every story, light and dark, Bootstrap on and off
```

Stories are under **Opor UI**. The toolbar switches the theme (light, dark) and **Bootstrap reset** (on by default):
every story is checked with Bootstrap 5's CSS loaded last, as in an app that uses it. The **Accessibility** panel runs
axe on each story.

## Use it in an Angular app

```bash
npm install @opor/tokens @opor/primitives @opor/ui @angular/cdk @angular/aria
```

`@opor/primitives` and `@opor/ui` always share a version: install the same one of both.

Load the tokens once, in `angular.json`:

```json
"styles": ["node_modules/@opor/tokens/tokens.css", "src/styles.scss"]
```

Import each component from its entry point:

```ts
import { OporButton } from '@opor/ui/button';

@Component({
  imports: [OporButton],
  template: `<button opor-button variant="primary" [loading]="saving()" (click)="save()">Save</button>`,
})
export class Settings {}
```

- **Dark theme:** `data-opor-theme="dark"` on `<html>` (or on any element, for a dark area).
- **Language of the library's own strings** (accessible names, announcements): English by default, Spanish included.
  `provideOporI18n({ locale: 'es' })` in the app's providers, or `inject(OporI18n).locale.set('es')` at runtime. Other
  languages: `provideOporI18n({ dictionaries: { fr: { … } } })`.
- **Tests:** each component ships a harness, `import { OporButtonHarness } from '@opor/ui/button/testing'`.
- The library does not depend on Bootstrap or DevExtreme and holds up under Bootstrap's reset.
- `@opor/ui/internal` is private to the components: do not import it in an app, it changes in any release. Every type a
  component's API uses is exported from that component's entry point.
- **Font:** the tokens ask for Söhne (`--opor-font-family-sans`, `--opor-font-family-mono`), with Inter, Geist Mono and
  the system fonts as fallbacks. The library does not ship the font files: Söhne is a commercial typeface, and an app
  that wants it loads it under its own licence (`@font-face`). Without it, the fallbacks are used.

## Release

Versions come from the Conventional Commits with `nx release`. `@opor/primitives` and `@opor/ui` are released together
with one version; `@opor/tokens` has its own:

```bash
pnpm nx release --dry-run
```

## Layout

```
packages/
  tokens/        src/primitive, src/semantic, src/themes (DTCG) · scripts/build.mjs (Style Dictionary)
  primitives/    <component>/src (one entry point per folder) · core · i18n
  ui/            <component>/src and <component>/testing · internal · .storybook
tools/           shared ESLint rules, stylelint plugin, Jest setup
```
