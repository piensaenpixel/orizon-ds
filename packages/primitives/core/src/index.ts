// Behaviour shared by the primitives and the UI components. No styles, no templates.
export { OporAnnouncer } from './announcer';
export { OporCheckedControl } from './checked-control';
export { oporIdList, oporOptionalBoolean, oporOptionalNumber, oporSame, type OporCompareWith } from './coerce';
export { oporDevWarn } from './dev';
export { OPOR_TONES, oporWarnUnknownTone, type OporTone } from './tone';
export { OPOR_FIELD_CONTROL, type OporFieldControl, type OporFieldLabelling } from './field-control';
export { oporFocus, oporFocusables, oporNextIndex, oporTabOut } from './focus';
export { oporBlockWhileInactive } from './inactive';
export { OporIdGenerator, oporId } from './id';
export { oporHasCount, oporInDocumentOrder } from './order';
export { oporIsOptionItem, oporOptionItems, type OporOptionItem, type OporOptions } from './options';
export { oporLandmark, type OporLandmark } from './landmark';
export { oporOwnInModal } from './modal-owns';
export { oporAnchored, oporTrigger, type OporAnchored, type OporAnchoredConfig, type OporOpenState, type OporTriggerTarget } from './anchored';
export {
  OPOR_DIALOG_PANE_CLASS,
  OPOR_DIALOG_TITLE_ATTRIBUTE,
  OPOR_SCRIM_CLASS,
  oporDialog,
  oporInertBackground,
  type OporDialogHandle,
  type OporDialogOpenConfig,
  type OporDialogOptions,
} from './dialog';
export { OporDialogSurface, OporTitledSurface, type OporSurfaceRender } from './dialog-surface';
export { OPOR_ANNOUNCE_COUNT_MS, oporAnnounceCount, type OporAnnounceCountOptions } from './announce-count';
export { OPOR_SHEET_QUERY, oporIsSheet, oporSheetDrag } from './sheet';
export { oporReplaceFocus } from './replace-focus';
export { oporScrollStop } from './scroll-stop';
export { OPOR_SECTION_LEVEL, OporSectionLevelPrimitive, oporClampLevel, oporSectionLevel, type OporSectionLevelContext } from './section-level';
export { OPOR_TYPEAHEAD_MS, OporTypeahead, oporIsTypeaheadKey } from './typeahead';
export { oporRovingFocus, type OporRovingFocusOptions } from './roving-focus';
export { oporTwoWay, type OporTwoWay } from './two-way';
export { OporSingleChoice } from './single-choice';
export { OporRovingChoice, type OporRovingItem } from './roving';
export { OporPausableTimer } from './timer';
export { OPOR_FOCUS_ACTION_SHORTCUT, oporIsShortcut, oporShortcut, type OporShortcutKeys } from './shortcut';
export { OPOR_TOAST_MS, OPOR_TOAST_RESUME_MS, OporToastStack, type OporToast, type OporToastOptions, type OporToastTone } from './toast';
export { OPOR_COPIED_MS, OPOR_COPY_MESSAGES, OporClipboard, oporCopied, type OporCopied } from './clipboard';
export { OPOR_OVERLAY_MESSAGES, OPOR_SEARCH_MESSAGES, OPOR_TOAST_MESSAGES } from './messages';
export { oporFormat, oporPlural } from './format';
export { oporDownloadText } from './download';
export { oporLayer, type OporLayer, type OporLayerConfig } from './layer';
export { OPOR_BASE_MS, OPOR_EXIT_MS, oporExit, oporPresence, oporReducedMotion, type OporExit } from './motion';
export {
  OporOverlay,
  oporConnectedPositions,
  type OporAlign,
  type OporAnchoredOverlayOptions,
  type OporOverlayOrigin,
  type OporSide,
} from './overlay';
