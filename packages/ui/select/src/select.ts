import { ChangeDetectionStrategy, Component, type TemplateRef, ViewEncapsulation, booleanAttribute, inject, input, viewChild } from '@angular/core';
import { OporSelectListboxPrimitive, OporSelectOptionPrimitive, OporSelectPrimitive } from '@opor/primitives/select';

/** Height 24, 28, 32 (default) or 36px: the field sizes (--opor-size-field-*), shared with Input and Button. */
export type OporSelectSize = 'xs' | 'sm' | 'md' | 'lg';
/** `default`: a field. `inline`: a value inside a sentence ("unused in the last [30 ▾] days"). */
export type OporSelectVariant = 'default' | 'inline';

/**
 * Select: pick one value from a short list. The element is a select-only combobox (W3C APG; behaviour in
 * OporSelectPrimitive) that opens a listbox in a CDK overlay. Focus never leaves it.
 *
 * - `options`: strings, numbers or `{ value, label, disabled?, hint? }`. A form control: `[(value)]`, `formControlName`
 *   or `ngModel`. `compareWith` for object values. `placeholder` shows, muted, when no option matches the value.
 * - `size`: `md` by default (32px), `sm` (28px) for toolbars; `variant="inline"` for a value inside a sentence; `isMono`
 *   for technical values.
 * - Name it: inside a Field the label names it (aria-labelledby; a click on the label focuses it); elsewhere `label`
 *   (aria-label) or `labelledBy` (the ids of what names it; it may change).
 * - `[(isOpen)]` is the state of the list (`closed` still emits, deprecated).
 * - It is as wide as its longest option, like a native select; give it a width to change that.
 * - `isMono` steps the font down one size from each size.
 *
 * ```html
 * <opor-field label="Window"><opor-select [options]="windows" formControlName="window" /></opor-field>
 * ```
 */
@Component({
  selector: 'opor-select',
  exportAs: 'oporSelect',
  imports: [OporSelectListboxPrimitive, OporSelectOptionPrimitive],
  hostDirectives: [
    {
      directive: OporSelectPrimitive,
      inputs: ['options', 'value', 'compareWith', 'disabled', 'label', 'labelledBy', 'isRequired', 'isInvalid', 'id', 'describedBy', 'isOpen'],
      outputs: ['valueChange', 'isOpenChange', 'closed'],
    },
  ],
  template: `
    <span class="value" data-opor-own>
      @for (o of select.items(); track $index) {
        <span class="sizer" aria-hidden="true">{{ o.label }}</span>
      }
      @if (placeholder()) {
        <span class="sizer" aria-hidden="true">{{ placeholder() }}</span>
      }
      <span class="text">{{ select.currentOption()?.label ?? placeholder() ?? '' }}</span>
    </span>
    <svg class="chevron" data-opor-own viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
    <ng-template #list>
      <div class="list" [oporSelectListboxPrimitive]="select" [attr.data-mono]="isMono() ? '' : null">
        @for (o of select.items(); track $index; let i = $index) {
          <div class="option" [oporSelectOptionPrimitive]="i">
            <span class="check" aria-hidden="true">
              @if (i === select.selected()) {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
              }
            </span>
            <span class="option-label">{{ o.label }}</span>
            @if (o.hint) {
              <span class="option-hint">{{ o.hint }}</span>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
  styleUrl: './select.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-select',
    '[attr.data-size]': 'size()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-mono]': 'isMono() ? "" : null',
  },
})
export class OporSelect<T = string> {
  readonly placeholder = input<string | undefined>(undefined);
  readonly size = input<OporSelectSize>('md');
  readonly variant = input<OporSelectVariant>('default');
  /** Monospace values: identifiers, SQL, numbers. */
  readonly isMono = input(false, { transform: booleanAttribute });

  protected readonly select = inject<OporSelectPrimitive<T>>(OporSelectPrimitive);
  private readonly list = viewChild.required<TemplateRef<unknown>>('list');

  constructor() {
    this.select.useTemplate(() => this.list());
  }
}
