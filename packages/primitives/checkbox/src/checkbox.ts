import { Directive, booleanAttribute, computed, forwardRef, input, linkedSignal, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, OporCheckedControl, type OporFieldControl, type OporFieldLabelling, oporIdList } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/**
 * Headless checkbox on a native `<button>`: no template, no styles (`role="checkbox"`). It ticks an item in a list or a
 * condition in a form.
 *
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean). A value written by the form does not emit
 *   `isCheckedChange`; only the person does. Click, Space and Enter tick it (native button).
 * - Named by its own text when it has some (the UI gives its id with `useOwnText`): inside a Field it then names itself
 *   and the Field becomes a group named by its label (`fieldLabelling` is `group`). Without text it is labelled by the
 *   Field's `<label for>`, else `label` (aria-label) or `labelledBy` (ids). It warns in development when nothing
 *   names it. `isRequired` and `isInvalid` set aria-required and aria-invalid.
 * - `isIndeterminate`: some but not all of the items it stands for are ticked (`aria-checked="mixed"`, `data-mixed`).
 *   Pressing it ticks it and drops the mixed state; the page recomputes `isIndeterminate` from the items.
 * - `disabled` (or the form) is the native `disabled`. "Coming soon": `disabled isDisabledInteractive` keeps it in the
 *   tab order with `aria-disabled="true"` and ignores activation, so a tooltip on the checkbox itself says why.
 *
 * `type="button"`, so it never submits a form. `data-checked` and `data-disabled` carry the state for styles and test
 * harnesses.
 *
 * ```html
 * <button oporCheckboxPrimitive [(isChecked)]="dwh">Include DWH</button>
 * ```
 */
@Directive({
  selector: 'button[oporCheckboxPrimitive]',
  exportAs: 'oporCheckboxPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporCheckboxPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporCheckboxPrimitive) },
  ],
  host: {
    type: 'button',
    role: 'checkbox',
    '[attr.id]': 'controlId()',
    '[attr.aria-checked]': 'mixed() ? "mixed" : checkedState() ? "true" : "false"',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'fc.ariaLabelledBy()',
    '[attr.aria-describedby]': 'fc.ariaDescribedBy()',
    '[attr.aria-invalid]': 'isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'fc.ariaRequired()',
    '[attr.disabled]': 'isInactive() && !isDisabledInteractive() ? "" : null',
    '[attr.aria-disabled]': 'isInactive() && isDisabledInteractive() ? "true" : null',
    '[attr.data-checked]': 'checkedState() && !mixed() ? "" : null',
    '[attr.data-mixed]': 'mixed() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class OporCheckboxPrimitive extends OporCheckedControl implements OporFieldControl {
  // The inputs, the form plumbing, focus() and the inactive click blocker come from OporCheckedControl
  /** Some but not all of the items it stands for are ticked ("Select all" over a list). */
  readonly isIndeterminate = input(false, { transform: booleanAttribute });
  /** Mixed now: follows `isIndeterminate`, and drops when the person presses it. */
  readonly mixed = linkedSignal(() => this.isIndeterminate());

  private readonly ownText = signal<() => string | null>(() => null);
  /** The id of its own visible text, which names it (set by the UI). */
  private readonly ownTextId = computed(() => this.ownText()());
  /** It has visible text of its own, which names it. */
  readonly hasOwnText = computed(() => !!this.ownTextId());

  protected readonly fc = oporFieldControl({
    prefix: 'opor-checkbox',
    labelling: 'for',
    name: 'A Checkbox',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: this.isRequired,
    // Its own text names it: an aria-label would hide that text (WCAG 2.5.3)
    label: () => (this.hasOwnText() ? null : this.label()),
    // Its own text names it through its id (so the name is the visible text), then `labelledBy`
    labelledBy: () => oporIdList(this.ownTextId(), this.labelledBy()),
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  /** `group` when its own text names it (the Field becomes a group), else `for` (`<label for>`). */
  readonly fieldLabelling = computed<OporFieldLabelling>(() => (this.hasOwnText() ? 'group' : 'for'));
  /** Invalid by its input or by the Field's error. */
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  protected readonly ariaLabel = this.fc.ariaLabel;

  /** A mixed checkbox becomes ticked when pressed. */
  protected override toggle(): void {
    if (this.mixed() && !this.isInactive()) {
      this.mixed.set(false);
      this.setChecked(true);
      return;
    }
    super.toggle();
  }

  /** @internal The UI gives the id of its visible text (projected content), or null when it has none. */
  useOwnText(textId: () => string | null): void {
    this.ownText.set(textId);
  }
}
