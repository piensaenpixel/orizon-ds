import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, type OporFieldControl, OporRovingChoice, oporDevWarn } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/**
 * Headless radio group of option cards: no template, no styles.
 *
 * - `role="radiogroup"`, named like every single-choice control: inside a Field it points at the Field's label and is
 *   described by its error and hint; elsewhere `label` (aria-label) or `labelledBy` (ids). It warns in development
 *   without a name. `isRequired` and `isInvalid` set aria-required and aria-invalid.
 * - One Tab stop (roving tabindex): the selected option when it is enabled, else the first enabled one.
 * - The arrows move and select, in both axes and following the reading direction (`Directionality`); Home and End go
 *   to the first and last enabled option. Disabled options are skipped.
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. A value written by the form does not emit
 *   `valueChange`; only the person does. `disabled` (or the form) disables every option and sets `aria-disabled`.
 * - `compareWith` tells two values apart (object values); by default the same value, or primitives that print the same.
 *
 * ```html
 * <div oporOptionGroupPrimitive label="Where does it run?" [(value)]="where">
 *   <button oporOptionPrimitive value="cloud">Oracle Cloud</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[oporOptionGroupPrimitive]',
  exportAs: 'oporOptionGroupPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporOptionGroupPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporOptionGroupPrimitive) },
  ],
  host: {
    role: 'radiogroup',
    '[attr.id]': 'controlId()',
    '[attr.aria-label]': 'fc.ariaLabel()',
    '[attr.aria-labelledby]': 'fc.ariaLabelledBy()',
    '[attr.aria-describedby]': 'fc.ariaDescribedBy()',
    '[attr.aria-invalid]': 'isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'fc.ariaRequired()',
    '[attr.aria-disabled]': 'isInactive() ? "true" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class OporOptionGroupPrimitive<T = string> extends OporRovingChoice<T, OporOptionPrimitive<T>> implements OporFieldControl {
  // value, compareWith, disabled, isInactive, chosen and the form plumbing come from OporSingleChoice
  /** Names the group (the question the options answer) when nothing labels it by id. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the group, besides the Field's label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly isRequired = input(false, { transform: booleanAttribute });
  /** Marks it invalid outside a Field (inside one, the Field's error does). */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);

  protected readonly fc = oporFieldControl({
    prefix: 'opor-option-group',
    labelling: 'labelledby',
    name: 'An option group (role="radiogroup")',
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
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  // The roving Tab stop, the arrows, register and focus() come from OporRovingChoice
}

/**
 * Headless option card, on a native `<button>`: no template, no styles.
 *
 * - Inside an `OporOptionGroupPrimitive` it is a radio (`role="radio"`, `aria-checked`) with a `value`, and takes part
 *   in the group's roving Tab stop. A click selects it.
 * - On its own it is a toggle button: `selected` sets `aria-pressed`; handle the click yourself.
 * - `disabled` (or a disabled group) is the native `disabled`: it leaves the tab order and the arrows skip it.
 *
 * `type="button"`, so it never submits a form. `data-selected` and `data-disabled` carry the state for styles and test
 * harnesses.
 */
@Directive({
  selector: 'button[oporOptionPrimitive]',
  exportAs: 'oporOptionPrimitive',
  host: {
    type: 'button',
    '[attr.disabled]': 'isInactive() ? "" : null',
    '[attr.role]': 'group ? "radio" : null',
    '[attr.aria-checked]': 'group ? isSelected() : null',
    '[attr.aria-pressed]': 'group ? null : isSelected()',
    '[attr.tabindex]': 'group ? (group.tabStop() === this ? 0 : -1) : null',
    '[attr.data-selected]': 'isSelected() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(click)': 'onClick()',
  },
})
export class OporOptionPrimitive<T = string> {
  /** Its value inside a group. */
  readonly value = input<T | undefined>(undefined);
  /** On its own (a toggle button): pressed. Inside a group the group's value decides. */
  readonly selected = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The group it belongs to, if any. */
  readonly group = inject<OporOptionGroupPrimitive<T>>(OporOptionGroupPrimitive, { optional: true });
  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  /** Disabled by its input or by its group. */
  readonly isInactive = computed(() => this.disabled() || !!this.group?.isInactive());
  /** Selected: the group's value in a group, `selected` on its own. */
  readonly isSelected = computed(() => (this.group ? this.group.isChosen(this.value()) : this.selected()));

  constructor() {
    const group = this.group;
    if (group) {
      group.register(this);
      inject(DestroyRef).onDestroy(() => group.unregister(this));
      afterNextRender(() => {
        if (this.value() === undefined) oporDevWarn('An option inside an option group needs a value.', this.element);
      });
    }
  }

  protected onClick(): void {
    const value = this.value();
    if (this.group && value !== undefined) this.group.choose(value);
  }
}
