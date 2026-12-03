import { DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, forwardRef, inject, input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, type OporFieldControl, OporRovingChoice, oporDevWarn } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/**
 * Headless segmented control: a row of buttons to pick one of a few options in place (a setting, a variant of the
 * view). No template, no styles.
 *
 * - `role="radiogroup"`, named like every single-choice control: inside a Field it points at the Field's label and is
 *   described by its error and hint; elsewhere `label` (aria-label) or `labelledBy` (ids). It warns in development
 *   without a name. `isRequired` and `isInvalid` set aria-required and aria-invalid.
 * - One Tab stop (roving tabindex): the selected option when it is enabled, else the first enabled one.
 * - The left and right arrows move and select, following the reading direction; Home and End go to the first and last
 *   enabled option. Disabled options are skipped. Up and down are left to the page (it scrolls).
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. A value written by the form does not emit
 *   `valueChange`; only the person does. `disabled` (or the form) disables every option and sets `aria-disabled`.
 * - `compareWith` tells two values apart (object values).
 *
 * ```html
 * <div oporSegmentedPrimitive label="Environment" [(value)]="env">
 *   <button oporSegmentPrimitive value="PRO">PRO</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[oporSegmentedPrimitive]',
  exportAs: 'oporSegmentedPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporSegmentedPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporSegmentedPrimitive) },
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
export class OporSegmentedPrimitive<T = string> extends OporRovingChoice<T, OporSegmentPrimitive<T>> implements OporFieldControl {
  // value, compareWith, disabled, isInactive, chosen and the form plumbing come from OporSingleChoice
  /** A row: only the left and right arrows move. */
  protected override readonly orientation = 'horizontal' as const;

  /** Names the group when nothing labels it by id. */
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
    prefix: 'opor-segmented',
    labelling: 'labelledby',
    name: 'A Segmented (role="radiogroup")',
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
 * One option of an `OporSegmentedPrimitive`, on a native `<button>`: a radio (`role="radio"`, `aria-checked`) with a
 * `value`, in the group's roving Tab stop. A click selects it. `disabled` (or a disabled group) is the native
 * `disabled`: it leaves the tab order and the arrows skip it.
 *
 * `type="button"`, so it never submits a form. `data-selected` and `data-disabled` carry the state for styles and test
 * harnesses.
 */
@Directive({
  selector: 'button[oporSegmentPrimitive]',
  exportAs: 'oporSegmentPrimitive',
  host: {
    type: 'button',
    role: 'radio',
    '[attr.disabled]': 'isInactive() ? "" : null',
    '[attr.aria-checked]': 'isSelected()',
    '[attr.tabindex]': 'group?.tabStop() === this ? 0 : -1',
    '[attr.data-selected]': 'isSelected() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(click)': 'onClick()',
  },
})
export class OporSegmentPrimitive<T = string> {
  readonly value = input<T | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The group it belongs to. */
  readonly group = inject<OporSegmentedPrimitive<T>>(OporSegmentedPrimitive, { optional: true });
  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  /** Disabled by its input or by its group. */
  readonly isInactive = computed(() => this.disabled() || !!this.group?.isInactive());
  readonly isSelected = computed(() => !!this.group?.isChosen(this.value()));

  constructor() {
    const group = this.group;
    if (group) {
      group.register(this);
      inject(DestroyRef).onDestroy(() => group.unregister(this));
    }
    afterNextRender(() => {
      if (!group) oporDevWarn('A segment (oporSegmentPrimitive) must be inside an oporSegmentedPrimitive.', this.element);
      else if (this.value() === undefined) oporDevWarn('A segment needs a value.', this.element);
    });
  }

  protected onClick(): void {
    const value = this.value();
    if (this.group && value !== undefined) this.group.choose(value);
  }
}
