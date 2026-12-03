// @opor/ui/internal: helpers shared by the @opor/ui components that only make sense for the UI (how a component looks
// or reads). Not public API: it can change in any release. Behaviour shared with the primitives lives in
// @opor/primitives/core instead.
export { oporHasContent, oporTextOf } from './content';
export { oporCssLength } from './css-length';
export { OPOR_FIELD_BUTTON_SIZE } from './field-button';
export { oporDescribeFilters, oporHarnessLabel } from './filters';
export { OporIcon, type OporIconName } from './icon';
export { oporEscapeHtml, oporHighlight, oporHighlightShell, oporHighlightSql, type OporCodeLanguage } from './highlight';
