import { Directive, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, OporCheckedControl, type OporFieldControl } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/**
 * Headless switch on a native `<button>`: no template, no styles. It takes effect at once (`role="switch"`).
 *
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean). A value written by the form does not emit
 *   `isCheckedChange`; only the person does. Click, Space and Enter flip it (native button).
 * - A field control (`OPOR_FIELD_CONTROL`, labelled with `<label for>`): inside a Field the label names it, its error
 *   and hint describe it. Elsewhere `label` (aria-label) or `labelledBy` (ids: the text of a settings row). It warns in
 *   development when nothing names it. `isRequired` and `isInvalid` set aria-required and aria-invalid.
 * - `disabled` (or the form) is the native `disabled`. "Coming soon": `disabled isDisabledInteractive` keeps it in the
 *   tab order with `aria-disabled="true"` and ignores activation, so a tooltip on the switch itself says why.
 *
 * `type="button"`, so it never submits a form. `data-checked` and `data-disabled` carry the state for styles and test
 * harnesses.
 *
 * ```html
 * <button oporTogglePrimitive label="Active" [(isChecked)]="active"></button>
 * ```
 */
@Directive({
  selector: 'button[oporTogglePrimitive]',
  exportAs: 'oporTogglePrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporTogglePrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporTogglePrimitive) },
  ],
  host: {
    type: 'button',
    role: 'switch',
    '[attr.id]': 'controlId()',
    '[attr.aria-checked]': 'checkedState() ? "true" : "false"',
    '[attr.aria-label]': 'fc.ariaLabel()',
    '[attr.aria-labelledby]': 'fc.ariaLabelledBy()',
    '[attr.aria-describedby]': 'fc.ariaDescribedBy()',
    '[attr.aria-invalid]': 'isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'fc.ariaRequired()',
    '[attr.disabled]': 'isInactive() && !isDisabledInteractive() ? "" : null',
    '[attr.aria-disabled]': 'isInactive() && isDisabledInteractive() ? "true" : null',
    '[attr.data-checked]': 'checkedState() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class OporTogglePrimitive extends OporCheckedControl implements OporFieldControl {
  // The inputs, the form plumbing, focus() and the inactive click blocker come from OporCheckedControl

  protected readonly fc = oporFieldControl({
    prefix: 'opor-toggle',
    labelling: 'for',
    name: 'A Toggle (role="switch")',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: this.isRequired,
    label: this.label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  /** Invalid by its input or by the Field's error. */
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
}
