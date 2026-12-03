import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporIcon } from '@opor/ui/internal';

/**
 * Field: a label, a control, an optional hint and an optional error.
 *
 * - An Input (or a Select on a native `<button>`) gets a real `<label for>`. A Select, a RadioGroup and an OptionGroup
 *   point at the label with aria-labelledby; a click on that label still focuses them, as `<label for>` would. The hint and the error describe the control (aria-describedby, error first), the error
 *   sets aria-invalid, and `isRequired` sets aria-required and shows an asterisk (hidden from screen readers).
 * - With anything else inside (a group of checkboxes) the Field becomes a `role="group"` named by its label.
 * - `error` shows a message under the control, in red with an icon (not colour alone). A hidden live region is always
 *   there: an error that appears or changes after the first render is announced; one there from the start is not.
 * - Slot: `[slot=label-end]` goes at the end of the label row (a counter, a link).
 *
 * ```html
 * <opor-field label="Port" hint="The listener port of the database." isRequired [error]="portError()">
 *   <input opor-input isMono formControlName="port" />
 * </opor-field>
 * ```
 */
@Component({
  selector: 'opor-field',
  imports: [OporIcon],
  exportAs: 'oporField',
  hostDirectives: [{ directive: OporFieldPrimitive, inputs: ['label', 'labelLang', 'hint', 'error', 'isRequired'] }],
  template: `
    @if (field.label()) {
      <div class="label-row" data-opor-own>
        @if (field.labelFor(); as id) {
          <label class="label" [for]="id" [id]="field.labelId" [attr.lang]="field.labelLang() || null">{{ field.label() }}</label>
        } @else {
          <span class="label" [id]="field.labelId" [attr.lang]="field.labelLang() || null">{{ field.label() }}</span>
        }
        @if (field.isRequired()) {
          <span class="required" aria-hidden="true">*</span>
        }
        <span class="label-end"><ng-content select="[slot=label-end]" /></span>
      </div>
    }
    <ng-content />
    @if (field.error()) {
      <span class="error" data-opor-own [id]="field.errorId">
        <svg class="error-icon" opor-icon name="alert-circle"></svg>
        {{ field.error() }}
      </span>
    }
    @if (field.hint()) {
      <span class="hint" data-opor-own [id]="field.hintId">{{ field.hint() }}</span>
    }
    <span class="opor-visually-hidden" data-opor-own role="alert">{{ field.announcement() }}</span>
  `,
  styleUrl: './field.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-field',
    '[attr.data-invalid]': 'field.isInvalid() ? "" : null',
    '(click)': 'onClick($event)',
  },
})
export class OporField {
  protected readonly field = inject(OporFieldPrimitive);

  // A plain text label (the control points at it by id) still focuses the control when clicked
  protected onClick(event: MouseEvent): void {
    if ((event.target as Element | null)?.closest('span.label')) this.field.focusControl();
  }
}
