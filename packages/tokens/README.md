# @opor/tokens

The Opor design tokens. Sources in [DTCG](https://www.designtokens.org/) format (`$value`, `$type`), built with
Style Dictionary 4. Never edit the generated files, and never write raw values in components: add or change a token here.

## Layers

| Layer | Source | In CSS | Who uses it |
|---|---|---|---|
| Primitive | `src/primitive/*.json` (`{primitive.color.indigo.600}`, `{primitive.dimension.8}`) | not emitted | only the semantic layer |
| Semantic | `src/semantic/*.json` (`{color.accent}`, `{size.control.md}`): references only, never raw values | `--opor-*` | components (`@opor/ui`) and apps |
| Theme | `src/themes/dark/*.json`: the semantic tokens that change in dark, one file per group or component | `[data-opor-theme="dark"]` | |

A semantic token that references another semantic token stays a `var()` in the CSS, so overriding
`--opor-color-accent` also moves `--opor-color-accent-hover`. References to primitives are resolved to their value.
The last path segment `default` is dropped from the name: `color.text.default` is `--opor-color-text`.

Shadows are DTCG shadow objects (`color`, `offsetX`, `offsetY`, `blur`, `spread`, `inset`) in the primitive layer; a
semantic shadow is a reference or a list of references (layers).

The build fails on a collision or an unresolved reference, a raw value in the semantic layer, a dark token without a
light counterpart, and a value it cannot print for its `$type`.

## Output

- `tokens.css`: light on `:root` and `[data-opor-theme="light"]`; the full set again on `[data-opor-theme="dark"]`, so
  a dark subtree works too, not only `<html>`. Load it once in the app (angular.json `styles`).
- `_tokens.scss`: `$opor-color-text: var(--opor-color-text);` and so on, for Sass users. They follow the theme.
- `tokens.json`: every semantic token by theme with its resolved value, for tools (the stylelint check reads it).
- `dtcg/`: the sources.

```json
"styles": ["node_modules/@opor/tokens/tokens.css", "src/styles.scss"]
```

Dark: `<html data-opor-theme="dark">` (or any element).

## Build

`pnpm nx build tokens` (`scripts/build.mjs`). `pnpm nx stylelint tokens` checks the generated CSS.
