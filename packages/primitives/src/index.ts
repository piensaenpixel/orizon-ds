// @opor/primitives has no primary API on purpose: import each primitive from its own entry point, e.g.
// `import { OporButtonPrimitive } from '@opor/primitives/button'`. There is no barrel, so parallel work on two
// primitives never touches the same file. ng-packagr needs the primary entry point to export something: this
// constant is that placeholder and nothing else.
export const OPOR_PRIMITIVES = '@opor/primitives';
