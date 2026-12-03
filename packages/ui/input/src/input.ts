import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { OporInputPrimitive } from '@opor/primitives/input';

/** Height 24, 28, 32 (default) or 36px: the field sizes (--opor-size-field-*), shared with Select and Button. */
export type OporInputSize = 'xs' | 'sm' | 'md' | 'lg';

/** `default`, a field; `inline`, a short value typed inside a sentence (PresetSelect's free field). */
export type OporInputVariant = 'default' | 'inline';

/**
 * Input: a text field on a native `<input>` (or `<textarea>` for several lines), so reactive and template forms work
 * through Angular's own value accessor and the element keeps every native attribute.
 *
 * - `size`: `md` by default (32px, beside a md Button); `sm` (28px) for toolbars and headers. The native `size`
 *   attribute is not used (the width comes from the layout).
 * - `isMono` for SQL, identifiers and numbers.
 * - `variant="inline"`: a short value inside a sentence, as tall as an inline Select and on its wash, centred; give
 *   it a width (`[style.width.ch]`).
 * - Wrap it in `opor-field` for a label, a hint and an error. Outside a Field, `isInvalid` sets aria-invalid and give it
 *   an `aria-label`.
 *
 * ```html
 * <opor-field label="Workflow name"><input opor-input formControlName="name" /></opor-field>
 * <input opor-input size="sm" placeholder="Filter…" aria-label="Filter" />
 * ```
 */
@Component({
  selector: 'input[opor-input], textarea[opor-input]',
  exportAs: 'oporInput',
  hostDirectives: [{ directive: OporInputPrimitive, inputs: ['id', 'describedBy', 'isInvalid', 'isRequired'] }],
  template: '',
  styleUrl: './input.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-input',
    '[attr.size]': 'null',
    '[attr.data-size]': 'size()',
    '[attr.data-mono]': 'isMono() ? "" : null',
    '[attr.data-variant]': 'variant() === "inline" ? "inline" : null',
  },
})
export class OporInput {
  readonly size = input<OporInputSize>('md');
  readonly variant = input<OporInputVariant>('default');
  /** Monospace text: SQL, identifiers, numbers. */
  readonly isMono = input(false, { transform: booleanAttribute });
}
