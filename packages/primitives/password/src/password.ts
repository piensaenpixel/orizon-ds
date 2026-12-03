import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, forwardRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, type OporFieldControl, oporDevWarn, oporFocus } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_PASSWORD_MESSAGES } from './messages';

/** `current-password` to sign in, `new-password` when creating one (password managers offer to generate it). */
export type OporPasswordAutocomplete = 'current-password' | 'new-password' | 'off';

/**
 * Headless password field: no template, no styles. Put it on the element around a native `<input>`
 * (`oporPasswordInputPrimitive`) and a `<button>` (`oporPasswordTogglePrimitive`) that shows what was typed.
 *
 * - A form control: `[(value)]`, `formControlName` or `ngModel` (a string). A value written by the form does not emit
 *   `valueChange`; only typing does. Touched when the input loses focus.
 * - A field control (`OPOR_FIELD_CONTROL`, labelled with `<label for>` on the input): inside a Field the label points at
 *   the input, its error and hint describe it. Elsewhere `label` (aria-label on the input) or `labelledBy`. It warns in
 *   development when nothing names it. `isRequired` and `isInvalid` set aria-required and aria-invalid on the input.
 * - `[(isShown)]`: the typed text is visible (`type="text"`). The toggle button is a toggle (`aria-pressed`) named
 *   "Show password" (`OporI18n`): the name stays, the pressed state says whether it is shown.
 * - `disabled` (or the form) disables the input; the toggle is disabled with it (bind `isInactive()`).
 *
 * ```html
 * <div oporPasswordPrimitive #pw="oporPasswordPrimitive" label="Password" formControlName="password">
 *   <input oporPasswordInputPrimitive />
 *   <button oporPasswordTogglePrimitive [attr.aria-label]="pw.messages().show" [disabled]="pw.isInactive()">…</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[oporPasswordPrimitive]',
  exportAs: 'oporPasswordPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporPasswordPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporPasswordPrimitive) },
  ],
  host: {
    // The name and the ids belong to the input inside, not to this wrapper
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.data-shown]': 'shown() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
  },
})
export class OporPasswordPrimitive implements ControlValueAccessor, OporFieldControl {
  readonly value = input<string>('');
  readonly valueChange = output<string>();
  /** The typed text is visible. Two-way: `[(isShown)]`; `<… isShown>` starts it shown. */
  readonly isShown = input(false, { transform: booleanAttribute });
  readonly isShownChange = output<boolean>();
  /** Shown or hidden: follows `isShown`, and `toggleShown()`. */
  readonly shown = linkedSignal(() => this.isShown());
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly autocomplete = input<OporPasswordAutocomplete>('current-password');
  readonly placeholder = input<string | undefined>(undefined);
  /** Names the input when nothing labels it by id. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the input, besides the Field's label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly isRequired = input(false, { transform: booleanAttribute });
  /** Marks it invalid outside a Field (inside one, the Field's error does). */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** The id of the input. */
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  protected readonly fc = oporFieldControl({
    prefix: 'opor-password',
    labelling: 'for',
    name: 'A Password',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: this.isRequired,
    label: this.label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  /** The input's id (a Field's `<label for>` points at it). */
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  readonly ariaLabel = this.fc.ariaLabel;
  readonly ariaLabelledBy = this.fc.ariaLabelledBy;
  readonly ariaDescribedBy = this.fc.ariaDescribedBy;
  readonly ariaRequired = this.fc.ariaRequired;
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  /** The password's strings in the current language (show). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_PASSWORD_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** The value on screen: follows `value`, and changes with typing or the form. */
  readonly current = linkedSignal(() => this.value() ?? '');
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());

  private readonly input = signal<HTMLInputElement | null>(null);
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (!this.input()) oporDevWarn('A Password needs an <input oporPasswordInputPrimitive> inside it.', host);
    });
  }

  /** Moves focus to the input (a click on a Field's label). */
  focus(): void {
    oporFocus(this.input());
  }

  /** Shows or hides what was typed, as the toggle button does. Ignored when disabled. */
  toggleShown(): void {
    if (this.isInactive()) return;
    this.shown.update((shown) => !shown);
    this.isShownChange.emit(this.shown());
  }

  /** @internal Called by the input. */
  registerInput(el: HTMLInputElement): void {
    this.input.set(el);
  }

  /** @internal The person typed. */
  typed(value: string): void {
    this.current.set(value);
    this.valueChange.emit(value);
    this.onChange(value);
  }

  /** @internal The input lost focus. */
  blurred(): void {
    this.onTouched();
  }

  writeValue(value: string | null): void {
    this.current.set(value ?? '');
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/**
 * The native `<input>` of an `OporPasswordPrimitive`: its type (password, or text while shown), id, value, name,
 * description, state and autocomplete come from the password around it. Monospace is up to the styles.
 */
@Directive({
  selector: 'input[oporPasswordInputPrimitive]',
  exportAs: 'oporPasswordInputPrimitive',
  host: {
    '[attr.type]': 'password.shown() ? "text" : "password"',
    '[attr.id]': 'password.controlId()',
    '[value]': 'password.current()',
    '[disabled]': 'password.isInactive()',
    '[attr.autocomplete]': 'password.autocomplete()',
    '[attr.placeholder]': 'password.placeholder() || null',
    '[attr.aria-label]': 'password.ariaLabel()',
    '[attr.aria-labelledby]': 'password.ariaLabelledBy()',
    '[attr.aria-describedby]': 'password.ariaDescribedBy()',
    '[attr.aria-invalid]': 'password.isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'password.ariaRequired()',
    autocapitalize: 'off',
    spellcheck: 'false',
    '(input)': 'password.typed($any($event.target).value)',
    '(blur)': 'password.blurred()',
  },
})
export class OporPasswordInputPrimitive {
  protected readonly password = inject(OporPasswordPrimitive);

  constructor() {
    this.password.registerInput(inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement);
  }
}

/**
 * The toggle `<button>` of an `OporPasswordPrimitive`: `aria-pressed` while the text is shown, `aria-controls` the input,
 * and a click shows or hides it. It does not name itself: bind the password's `messages().show` as its name (or pass
 * it to IconButton's `label`), and `isInactive()` as its `disabled`.
 */
@Directive({
  selector: 'button[oporPasswordTogglePrimitive]',
  exportAs: 'oporPasswordTogglePrimitive',
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'password.shown()',
    '[attr.aria-controls]': 'password.controlId()',
    '(click)': 'password.toggleShown()',
  },
})
export class OporPasswordTogglePrimitive {
  protected readonly password = inject(OporPasswordPrimitive);
}
