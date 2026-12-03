import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OporPasswordInputPrimitive, OporPasswordPrimitive, OporPasswordTogglePrimitive } from '@opor/primitives/password';
import { OporIconButton } from '@opor/ui/icon-button';
import { OPOR_FIELD_BUTTON_SIZE } from '@opor/ui/internal';

/** Height 24, 28, 32 (default) or 36px: the field sizes (--opor-size-field-*), shared with Input and Select. */
export type OporPasswordSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Password: a field (mono) with a "Show password" toggle that shows what was typed; its icon cross-fades from an eye
 * to a crossed-out eye. The toggle keeps its name and says its state with `aria-pressed`.
 *
 * - Wrap it in `opor-field`: the label points at the input, the hint and error describe it. Outside a Field, give it a
 *   `label`.
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. `[(isShown)]` shows the text.
 * - `autocomplete`: `current-password` by default; `new-password` when creating one.
 * - `size`: `md` by default (32px, like an Input); `xs`, `sm`, `lg`.
 *
 * ```html
 * <opor-field label="Password"><opor-password formControlName="password" /></opor-field>
 * ```
 */
@Component({
  selector: 'opor-password',
  exportAs: 'oporPassword',
  imports: [OporIconButton, OporPasswordInputPrimitive, OporPasswordTogglePrimitive],
  hostDirectives: [
    {
      directive: OporPasswordPrimitive,
      inputs: ['value', 'isShown', 'disabled', 'autocomplete', 'placeholder', 'label', 'labelledBy', 'isRequired', 'isInvalid', 'id', 'describedBy'],
      outputs: ['valueChange', 'isShownChange'],
    },
  ],
  template: `
    <input class="input" oporPasswordInputPrimitive />
    <button
      opor-icon-button
      data-opor-own
      oporPasswordTogglePrimitive
      [size]="buttonSize()"
      [label]="password.messages().show"
      [disabled]="password.isInactive()"
      [attr.lang]="password.langAttribute()"
    >
      <span slot="icon" class="swap" [class.is-on]="password.shown()">
        <svg class="from" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <svg class="to" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
          <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
          <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
          <path d="m2 2 20 20" />
        </svg>
      </span>
    </button>
  `,
  styleUrl: './password.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-password',
    '[attr.data-size]': 'size()',
    '[attr.data-invalid]': 'password.isMarkedInvalid() ? "" : null',
  },
})
export class OporPassword {
  readonly size = input<OporPasswordSize>('md');

  protected readonly password = inject(OporPasswordPrimitive);
  protected readonly buttonSize = computed(() => OPOR_FIELD_BUTTON_SIZE[this.size()]);
}
