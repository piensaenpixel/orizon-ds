import { Directive, ElementRef, booleanAttribute, forwardRef, inject, input } from '@angular/core';
import { OPOR_FIELD_CONTROL, type OporFieldControl, oporFocus } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/**
 * Headless text field on a native `<input>` or `<textarea>`: no template, no styles. Reactive and template forms work
 * through Angular's own value accessor, because it is a native control.
 *
 * - It is a field control (`OPOR_FIELD_CONTROL`, labelled with `<label for>`): inside a Field it takes an id the label
 *   points at, is described by the Field's error and hint (`aria-describedby`, error first), and gets `aria-invalid`
 *   from the error and `aria-required` from the Field's `isRequired` or its own.
 * - `id`: your own id; otherwise one is generated. `describedBy`: more ids for aria-describedby, before the Field's.
 * - `isInvalid` sets aria-invalid outside a Field, or on top of the Field's error. `isRequired` sets aria-required
 *   (the form does the checking).
 * - In development it warns when nothing names it (a Field label, `<label for>`, aria-label or aria-labelledby).
 *
 * ```html
 * <input oporInputPrimitive formControlName="name" />
 * ```
 */
@Directive({
  selector: 'input[oporInputPrimitive], textarea[oporInputPrimitive]',
  exportAs: 'oporInputPrimitive',
  providers: [{ provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporInputPrimitive) }],
  host: {
    '[attr.id]': 'controlId()',
    '[attr.aria-describedby]': 'fc.ariaDescribedBy()',
    '[attr.aria-invalid]': 'isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'fc.ariaRequired()',
  },
})
export class OporInputPrimitive implements OporFieldControl {
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);
  /** Marks it invalid (aria-invalid) outside a Field, or on top of the Field's error. */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** Sets aria-required (the form does the checking), besides the Field's `isRequired`. */
  readonly isRequired = input(false, { transform: booleanAttribute });

  protected readonly fc = oporFieldControl({
    prefix: 'opor-input',
    labelling: 'for',
    name: 'An input',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: this.isRequired,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  /** Invalid by its input or by the Field's error. */
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  focus(): void {
    oporFocus(this.host);
  }
}
