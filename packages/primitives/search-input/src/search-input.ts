import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  OPOR_FIELD_CONTROL,
  OPOR_SEARCH_MESSAGES,
  type OporFieldControl,
  oporAnnounceCount,
  oporDevWarn,
  oporFocus,
  oporOptionalNumber,
  oporTwoWay,
} from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * Headless search field: no template, no styles. Put it on the element around a native `<input>`
 * (`oporSearchInputControlPrimitive`) and, while there is text, a `<button>` that empties it
 * (`oporSearchInputClearPrimitive`). `OporSearchInput` (`opor-search-input`) draws it.
 *
 * - A form control: `[(value)]`, `formControlName` or `ngModel` (a string). A value written by the form does not emit
 *   `valueChange`; only typing and clearing do. Touched when the input loses focus.
 * - A field control (`<label for>` on the input): inside a Field the label names it. Elsewhere `label` (aria-label) or
 *   `labelledBy`; with neither it is named "Search" (`OporI18n`). The placeholder is "Search…" unless given.
 * - Escape empties it (and goes no further); with nothing typed Escape goes on to what is around it (a popover closes).
 * - `resultCount`: how many results the current text finds. After the person types, it is announced ("3 results",
 *   "No results") once typing pauses.
 */
@Directive({
  selector: '[oporSearchInputPrimitive]',
  exportAs: 'oporSearchInputPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporSearchInputPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporSearchInputPrimitive) },
  ],
  host: {
    // The name and the ids belong to the input inside, not to this wrapper
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '[attr.data-empty]': 'current() ? null : ""',
  },
})
export class OporSearchInputPrimitive implements ControlValueAccessor, OporFieldControl {
  readonly value = input<string | null | undefined>('');
  readonly valueChange = output<string>();
  /** Shown while it is empty; "Search…" by default. */
  readonly placeholder = input<string | null | undefined>(undefined);
  /** Names the input when nothing labels it by id; "Search" by default. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the input, besides the Field's label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** The id of the input. */
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);
  /** How many results the current text finds: announced after the person types. */
  readonly resultCount = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The search strings in the current language (label, placeholder, clear, results). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_SEARCH_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;
  protected readonly fc = oporFieldControl({
    prefix: 'opor-search',
    labelling: 'for',
    name: 'A SearchInput',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: () => false,
    label: () => this.label() || this.messages().label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  /** The input's id (a Field's `<label for>` points at it). */
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  readonly ariaLabelledBy = this.fc.ariaLabelledBy;
  /** Its own name, unless a Field's `<label for>` already names it. */
  readonly ariaLabel = computed(() => (this.field?.names() ? null : this.fc.ariaLabel()));
  readonly ariaDescribedBy = this.fc.ariaDescribedBy;
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  readonly placeholderText = computed(() => this.placeholder() ?? this.messages().placeholder);

  /** The text on screen: follows `value`, and changes with typing, clearing or the form. */
  private readonly model = oporTwoWay(
    computed(() => this.value() ?? ''),
    this.valueChange,
  );
  readonly current = this.model.value;
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());

  private readonly input = signal<HTMLInputElement | null>(null);
  private readonly typed = signal(false);
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    afterNextRender(() => {
      if (!this.input()) oporDevWarn('A SearchInput needs an <input oporSearchInputControlPrimitive> inside it.', this.host);
    });
    // After the person types, say how many results the text finds, once typing pauses
    oporAnnounceCount({
      count: () => this.resultCount(),
      query: () => this.current(),
      when: () => this.typed() && !!this.current().trim(),
      from: () => this.host,
    });
  }

  /** Moves focus to the input. */
  focus(): void {
    oporFocus(this.input());
  }

  /** Empties it as the person would (emits) and keeps focus in the input. */
  clear(): void {
    if (this.isInactive()) return;
    this.write('');
    this.focus();
  }

  /** @internal Called by the input. */
  registerInput(el: HTMLInputElement): void {
    this.input.set(el);
  }

  /** @internal The person typed. */
  onInput(value: string): void {
    this.typed.set(true);
    this.write(value);
  }

  /** @internal Escape empties it; with nothing typed it goes on (a popover around it closes). */
  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.current()) return;
    event.preventDefault();
    event.stopPropagation();
    this.clear();
  }

  /** @internal The input lost focus. */
  blurred(): void {
    this.onTouched();
  }

  private write(value: string): void {
    if (this.model.set(value)) this.onChange(value);
  }

  writeValue(value: string | null): void {
    this.model.write(value ?? '');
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

/** The native `<input>` of an `OporSearchInputPrimitive`: its id, value, name, placeholder and state come from it. */
@Directive({
  selector: 'input[oporSearchInputControlPrimitive]',
  exportAs: 'oporSearchInputControlPrimitive',
  host: {
    type: 'search',
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
    '[attr.id]': 'search.controlId()',
    '[value]': 'search.current()',
    '[disabled]': 'search.isInactive()',
    '[attr.placeholder]': 'search.placeholderText() || null',
    '[attr.aria-label]': 'search.ariaLabel()',
    '[attr.aria-labelledby]': 'search.ariaLabelledBy()',
    '[attr.aria-describedby]': 'search.ariaDescribedBy()',
    '[attr.aria-invalid]': 'search.isMarkedInvalid() ? "true" : null',
    '(input)': 'search.onInput($any($event.target).value)',
    '(keydown)': 'search.onKeydown($event)',
    '(blur)': 'search.blurred()',
  },
})
export class OporSearchInputControlPrimitive {
  protected readonly search = inject(OporSearchInputPrimitive);

  constructor() {
    this.search.registerInput(inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement);
  }
}

/**
 * The `<button>` that empties an `OporSearchInputPrimitive`: render it while there is text. It does not name itself:
 * bind the search's `messages().clear` as its name (or pass it to IconButton's `label`).
 */
@Directive({
  selector: 'button[oporSearchInputClearPrimitive]',
  exportAs: 'oporSearchInputClearPrimitive',
  host: {
    type: 'button',
    '[attr.aria-controls]': 'search.controlId()',
    '(click)': 'search.clear()',
  },
})
export class OporSearchInputClearPrimitive {
  protected readonly search = inject(OporSearchInputPrimitive);
}
