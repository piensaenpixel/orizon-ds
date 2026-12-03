import { InjectionToken, type Signal } from '@angular/core';

/**
 * How a Field names the control inside it:
 * - `for`: a real `<label for>` pointing at the control's id (Input, Textarea, a Checkbox or Toggle without text).
 * - `labelledby`: the control points at the label with aria-labelledby (RadioGroup: a radiogroup cannot be labelled
 *   by `<label for>`; Select: its combobox is not a labelable element).
 * - `group`: the control names itself (a Checkbox with its own text); the Field becomes a group named by its label.
 */
export type OporFieldLabelling = 'for' | 'labelledby' | 'group';

/**
 * A control a Field can label and describe: Input, Password, Select, RadioGroup, OptionGroup, Segmented, Checkbox and
 * Toggle provide it, most of it through `oporFieldControl` (@opor/primitives/field); anything else inside a Field makes
 * the Field a group named by its label. The control reads the Field
 * back (`inject(OporFieldPrimitive, { optional: true })` from `@opor/primitives/field`) for aria-describedby,
 * aria-invalid and aria-required.
 */
export interface OporFieldControl {
  readonly controlId: Signal<string>;
  readonly fieldLabelling: Signal<OporFieldLabelling>;
  /** Moves focus into the control: a click on a label that names it by id does what `<label for>` does natively. */
  focus?(): void;
}

export const OPOR_FIELD_CONTROL = new InjectionToken<OporFieldControl>('OPOR_FIELD_CONTROL');
