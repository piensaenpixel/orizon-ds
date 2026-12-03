import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporTogglePrimitive } from '@opor/primitives/toggle';

/**
 * Toggle: a switch that takes effect at once (a setting, turning a schedule on). On a native `<button>`
 * (`role="switch"`). For a choice confirmed later with Save, or one item of a list, use a Checkbox.
 *
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean).
 * - Named by the label of the Field around it, else `label` (aria-label) or `labelledBy` (the id of the text that
 *   names it in a settings row). It has no text of its own.
 * - `disabled` when it is not available. "Coming soon": `disabled isDisabledInteractive` keeps it focusable and ignores
 *   activation, so a tooltip on the switch itself says why (`oporTooltip="Coming soon"`).
 * - The track is 20px tall and its target reaches 24px. On: the ink track with the knob at the end; never colour alone.
 *
 * ```html
 * <button opor-toggle label="Active" [(isChecked)]="active"></button>
 * ```
 */
@Component({
  selector: 'button[opor-toggle]',
  exportAs: 'oporToggle',
  hostDirectives: [
    {
      directive: OporTogglePrimitive,
      inputs: ['isChecked', 'disabled', 'isDisabledInteractive', 'isRequired', 'isInvalid', 'label', 'labelledBy', 'id', 'describedBy'],
      outputs: ['isCheckedChange'],
    },
  ],
  template: `<span class="knob" data-opor-own aria-hidden="true"></span>`,
  styleUrl: './toggle.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-toggle' },
})
export class OporToggle {
  protected readonly primitive = inject(OporTogglePrimitive);
}
