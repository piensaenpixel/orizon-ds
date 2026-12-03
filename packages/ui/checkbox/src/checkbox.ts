import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, inject, viewChild } from '@angular/core';
import { oporId } from '@opor/primitives/core';
import { OporCheckboxPrimitive } from '@opor/primitives/checkbox';
import { oporHasContent, OporIcon } from '@opor/ui/internal';

/**
 * Checkbox: ticks an item in a list, or a condition in a form that is confirmed later (Save). On a native `<button>`
 * (`role="checkbox"`). For a setting that takes effect at once, use a Toggle.
 *
 * - The default slot is its visible text ("Include DWH"): it names the checkbox and clicking it ticks the box. Inside a
 *   Field the Field then becomes a group named by its label (a list of checkboxes).
 * - Without text (the first cell of a table row), name it with `label` (aria-label), `labelledBy` (ids) or the label of
 *   the Field around it.
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean). `isIndeterminate` for a "Select all" over a list
 *   that is partly ticked: a dash and `aria-checked="mixed"`; pressing it ticks it.
 * - `disabled` when it is not available. "Coming soon": `disabled isDisabledInteractive` keeps it focusable and ignores
 *   activation, so a tooltip on the checkbox itself says why (`oporTooltip="Coming soon"`).
 * - The box is 16px; the row (or the box alone) reaches a 24px target. Ticked: the ink box with a check.
 *
 * ```html
 * <button opor-checkbox [(isChecked)]="dwh">Include DWH</button>
 * <button opor-checkbox label="Select PROD_ACME_01" [(isChecked)]="row.selected"></button>
 * ```
 */
@Component({
  selector: 'button[opor-checkbox]',
  imports: [OporIcon],
  exportAs: 'oporCheckbox',
  hostDirectives: [
    {
      directive: OporCheckboxPrimitive,
      inputs: ['isChecked', 'isIndeterminate', 'disabled', 'isDisabledInteractive', 'isRequired', 'isInvalid', 'label', 'labelledBy', 'id', 'describedBy'],
      outputs: ['isCheckedChange'],
    },
  ],
  template: `
    <span class="box" data-opor-own aria-hidden="true">
      <svg class="check" opor-icon name="check"></svg>
      <svg class="dash" opor-icon name="dash"></svg>
    </span>
    <span #text class="text" [id]="textId"><ng-content /></span>
  `,
  styleUrl: './checkbox.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-checkbox',
    '[attr.data-has-text]': 'hasText() ? "" : null',
  },
})
export class OporCheckbox {
  protected readonly primitive = inject(OporCheckboxPrimitive);
  protected readonly textId = `${oporId('opor-checkbox')}-text`;
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  protected readonly hasText = oporHasContent(() => this.text().nativeElement);

  constructor() {
    this.primitive.useOwnText(() => (this.hasText() ? this.textId : null));
  }
}
