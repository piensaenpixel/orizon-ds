import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { type OporOptions, oporId, oporOptionItems } from '@opor/primitives/core';
import { OporRadioGroupPrimitive, OporRadioPrimitive } from '@opor/primitives/radio-group';

/**
 * RadioGroup: one answer out of a few, as a list of native radios, each with a label and an optional hint. For
 * questions (Yes / No / I don't know) and settings; to switch a view use a segmented control instead. It grows to any
 * number of options and any label length, and reads the same on a phone. The arrow keys move between the options
 * (native).
 *
 * - `label` is the question. It names the group for screen readers; `hasVisibleLabel` also shows it above the options.
 *   Inside a Field, leave `label` out: the Field's label names it and its hint and error describe it.
 * - `options`: strings, numbers or `{ value, label, hint?, disabled? }`. A form control: `[(value)]`,
 *   `formControlName` or `ngModel`. `compareWith` for object values.
 * - `disabled` turns off every option; `disabled` on an option, only that one.
 *
 * ```html
 * <opor-radio-group label="Is this expected?" [options]="['Yes', 'No', 'I don’t know']" [(value)]="answer" />
 * ```
 */
@Component({
  selector: 'opor-radio-group',
  exportAs: 'oporRadioGroup',
  imports: [OporRadioPrimitive],
  hostDirectives: [
    {
      directive: OporRadioGroupPrimitive,
      inputs: ['value', 'compareWith', 'disabled', 'isRequired', 'isInvalid', 'id', 'name', 'describedBy', 'labelledBy'],
      outputs: ['valueChange'],
    },
  ],
  template: `
    @if (label()) {
      <span class="legend" data-opor-own [class.opor-visually-hidden]="!hasVisibleLabel()" [id]="labelId">{{ label() }}</span>
    }
    @for (o of items(); track $index; let i = $index) {
      <label class="opor-radio" [attr.data-disabled]="o.disabled || group.isInactive() ? '' : null" [attr.data-checked]="group.isChosen(o.value) ? '' : null">
        <input
          type="radio"
          oporRadioPrimitive
          [value]="o.value"
          [disabled]="!!o.disabled"
          [attr.aria-labelledby]="optionId(i) + '-label'"
          [attr.aria-describedby]="o.hint ? optionId(i) + '-hint' : null"
        />
        <span class="text">
          <span class="option-label" [id]="optionId(i) + '-label'">{{ o.label }}</span>
          @if (o.hint) {
            <span class="option-hint" [id]="optionId(i) + '-hint'">{{ o.hint }}</span>
          }
        </span>
      </label>
    }
  `,
  styleUrl: './radio-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-radio-group',
  },
})
export class OporRadioGroup<T = string> {
  /** The question. Names the group; shown only with `hasVisibleLabel`. */
  readonly label = input<string | undefined>(undefined);
  /** Shows `label` above the options (otherwise it is for screen readers only). */
  readonly hasVisibleLabel = input(false, { transform: booleanAttribute });
  readonly options = input.required<OporOptions<T>>();

  private readonly uid = oporId('opor-radio');
  protected readonly labelId = `${this.uid}-legend`;
  protected readonly items = computed(() => oporOptionItems<T>(this.options()));

  protected readonly group = inject<OporRadioGroupPrimitive<T>>(OporRadioGroupPrimitive);

  constructor() {
    // The question names the group, besides a Field's label
    this.group.useLabel(() => (this.label() ? this.labelId : null));
  }

  protected optionId(i: number): string {
    return `${this.uid}-${i}`;
  }
}
