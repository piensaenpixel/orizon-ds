// @opor/ui has no primary API on purpose: import each component from its own entry point, e.g.
// `import { OporButton } from '@opor/ui/button'`. There is no barrel, so parallel work on two components never
// touches the same file. ng-packagr needs the primary entry point to export something: this constant is that
// placeholder and nothing else. @opor/ui/internal is private to the components (see its index.ts).
export const OPOR_UI = '@opor/ui';
