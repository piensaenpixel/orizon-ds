import { Directive, afterNextRender, booleanAttribute, computed, contentChild, effect, input, signal, untracked } from '@angular/core';
import { OPOR_FIELD_CONTROL, oporId, oporIdList } from '@opor/primitives/core';

/**
 * Headless field behaviour: the ids and the ARIA that link a label, a hint and an error to the control inside. No
 * template, no styles: `OporField` (`@opor/ui/field`) renders them.
 *
 * - The control is the first `OPOR_FIELD_CONTROL` in its content (Input, Select, RadioGroup…). It reads the field back
 *   (`inject(OporFieldPrimitive, { optional: true })`) for `describedBy()`, `isInvalid()` and `isRequired()`.
 * - How the label names it depends on the control (`fieldLabelling`): `for` renders a real `<label for>` (`labelFor()`),
 *   `labelledby` points the control at the label (`labelledBy()`), and with no such control (`group`) the host becomes a
 *   `role="group"` named by its label.
 * - `announcement()` is the error once it appears or changes after the first render, for a live region that is always
 *   in the page (`role="alert"`). An error that is there from the start is not announced.
 *
 * ```html
 * <div oporFieldPrimitive #field="oporFieldPrimitive" label="Port" [error]="error()">
 *   <label [for]="field.labelFor()" [id]="field.labelId">Port</label>
 *   <input oporInputPrimitive />
 * </div>
 * ```
 */
@Directive({
  selector: '[oporFieldPrimitive]',
  exportAs: 'oporFieldPrimitive',
  host: {
    '[attr.role]': 'isGroup() ? "group" : null',
    '[attr.aria-labelledby]': 'isGroup() ? labelId : null',
    '[attr.aria-describedby]': 'isGroup() ? describedBy() : null',
  },
})
export class OporFieldPrimitive {
  readonly label = input<string | undefined>(undefined);
  /** `lang` for the label, when it is in another language than the page (a library string). */
  readonly labelLang = input<string | null | undefined>(undefined);
  readonly hint = input<string | undefined>(undefined);
  /** The message under the control; any text marks the control invalid. */
  readonly error = input<string | null | undefined>(undefined);
  /** Sets aria-required on the control (the form does the checking). */
  readonly isRequired = input(false, { transform: booleanAttribute });

  /** The control the field labels and describes. */
  readonly control = contentChild(OPOR_FIELD_CONTROL, { descendants: true });

  private readonly uid = oporId('opor-field');
  readonly labelId = `${this.uid}-label`;
  readonly hintId = `${this.uid}-hint`;
  readonly errorId = `${this.uid}-error`;

  private readonly labelling = computed(() => this.control()?.fieldLabelling() ?? 'group');
  /** The id for `<label for>`, when the control is labelled that way; null otherwise (render a plain text label). */
  readonly labelFor = computed(() => (this.labelling() === 'for' ? (this.control()?.controlId() ?? null) : null));
  /** The label's id, for a control that points at it with aria-labelledby (RadioGroup). */
  readonly labelledBy = computed(() => (this.label() && this.labelling() === 'labelledby' ? this.labelId : null));
  /** The field gives the control its name, so the control need not warn about a missing one. */
  readonly names = computed(() => !!this.label() && this.labelling() !== 'group');
  /** No control that can be labelled: the field is a group named by its label. */
  readonly isGroup = computed(() => this.labelling() === 'group' && !!this.label());
  /** The ids the control is described by: the error first, then the hint. */
  readonly describedBy = computed(() => oporIdList(this.error() && this.errorId, this.hint() && this.hintId));
  readonly isInvalid = computed(() => !!this.error());

  /** A click on a label that names the control by id: focus the control, as `<label for>` does. */
  focusControl(): void {
    if (this.labelling() === 'labelledby') this.control()?.focus?.();
  }

  private readonly announced = signal('');
  /** What the live region says: the error, once it appears or changes after the first render. */
  readonly announcement = this.announced.asReadonly();
  private readonly rendered = signal(false);

  constructor() {
    afterNextRender(() => this.rendered.set(true));
    effect(() => {
      const error = this.error();
      if (untracked(this.rendered)) this.announced.set(error || '');
    });
  }
}
