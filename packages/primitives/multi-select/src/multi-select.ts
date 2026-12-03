import {
  Directive,
  ElementRef,
  type TemplateRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  OPOR_FIELD_CONTROL,
  OPOR_SEARCH_MESSAGES,
  type OporCompareWith,
  type OporFieldControl,
  type OporOptions,
  type OporTriggerTarget,
  OporTypeahead,
  oporAnchored,
  oporBlockWhileInactive,
  oporFocus,
  oporFormat,
  oporId,
  oporIdList,
  oporIsTypeaheadKey,
  oporNextIndex,
  oporOptionItems,
  oporSame,
  oporTabOut,
  oporTrigger,
  oporTwoWay,
} from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_MULTI_SELECT_MESSAGES } from './messages';

/** The index of the "All" option (`[oporMultiSelectOptionPrimitive]="-1"`). */
export const OPOR_MULTI_SELECT_ALL = -1;

const OPTION = '[role="checkbox"]';

/**
 * Headless MultiSelect: a button that opens a small non-modal dialog under it, in a CDK overlay, with a search field
 * and a group of checkboxes, one per option, plus "All". No styles: `OporMultiSelect` (`opor-multi-select`) draws it.
 * Render the button with `[oporMultiSelectTriggerPrimitive]`, the panel (from the template given with `useTemplate`)
 * with `[oporMultiSelectPanelPrimitive]` and each option with `[oporMultiSelectOptionPrimitive]="index"` (-1: All).
 *
 * - `options`: strings, numbers or `{ value, label, disabled?, hint? }`. `[(value)]` (or a form control) is the list of
 *   ticked values; an empty list means All (no filter). Ticking All empties it; unticking the last one goes back to All.
 * - Name: inside a Field its button is named by the label plus what is ticked ("Schemas, CORE, BATCH"); elsewhere by
 *   `label`. The panel is "Choose <label>".
 * - Keyboard: ArrowDown or ArrowUp on the button opens it; focus goes to the search field; the up and down arrows move
 *   between the search field and the options; letters jump between the options (type-ahead); Space ticks. Escape (with
 *   an empty search), a click outside and Tab out close it; focus goes back to the button. `[(isOpen)]` is its state.
 * - Inside an open `aria-modal` dialog the panel is added to the dialog's `aria-owns` while it is open.
 */
@Directive({
  selector: '[oporMultiSelectPrimitive]',
  exportAs: 'oporMultiSelectPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporMultiSelectPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporMultiSelectPrimitive) },
  ],
  host: {
    // The name and the ids belong to the button inside, not to this wrapper
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '[attr.data-open]': 'isShown() ? "" : null',
  },
})
export class OporMultiSelectPrimitive<T = string> implements ControlValueAccessor, OporFieldControl {
  readonly options = input.required<OporOptions<T>>();
  /** The ticked values; empty means All. */
  readonly value = input<readonly T[] | null | undefined>(undefined);
  readonly valueChange = output<T[]>();
  /** How to tell two values apart (objects from an API). */
  readonly compareWith = input<OporCompareWith<T> | null | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Names it when nothing labels it by id ("Schemas"). */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it, besides the Field's label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** The id of the button. */
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);
  /** What the options are ("schemas"): in the hint of All and the name of the search field. "items" by default. */
  readonly unit = input<string | null | undefined>(undefined);
  /** The label of the All option, and what the button shows then. "All" by default. */
  readonly allLabel = input<string | null | undefined>(undefined);
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** MultiSelect's strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_MULTI_SELECT_MESSAGES]);
  /** The shared search strings (its filter's name, no matches). */
  readonly searchMessages = computed(() => this.i18n.messages()[OPOR_SEARCH_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;
  protected readonly fc = oporFieldControl({
    prefix: 'opor-multi-select',
    labelling: 'labelledby',
    name: 'A MultiSelect',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: () => false,
    label: this.label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  readonly ariaDescribedBy = this.fc.ariaDescribedBy;
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  readonly panelId = oporId('opor-multi-select-panel');
  /** The id of the text on the button (what is ticked), part of its name. */
  readonly valueId = `${this.panelId}-value`;

  /** The options as `{ value, label }`. */
  readonly items = computed(() => oporOptionItems<T>(this.options()));
  /** The ticked values on screen: follows `value`, and changes with the person or the form. */
  private readonly model = oporTwoWay<T[]>(
    computed(() => [...(this.value() ?? [])]),
    this.valueChange,
    (a, b) => a.length === b.length && a.every((v, i) => oporSame(v, b[i], this.compareWith())),
  );
  readonly current = this.model.value;
  /** Nothing ticked: All. */
  readonly isAll = computed(() => !this.current().length);
  /** The search text. */
  readonly query = signal('');
  /** The options that match the search, with their index in `items()`. */
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.items()
      .map((item, index) => ({ ...item, index }))
      .filter((o) => o.label.toLowerCase().includes(q));
  });
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());

  readonly unitText = computed(() => this.unit()?.trim() || this.messages().items);
  readonly allText = computed(() => this.allLabel()?.trim() || this.messages().all);
  /** `lang` for All's name: only when it is the library's text (no `allLabel`) and differs from the page's. */
  readonly allLang = computed(() => (this.allLabel()?.trim() ? null : this.langAttribute()));
  /** The id of the hidden text that describes All ("No filter"). */
  readonly allDescriptionId = `${this.panelId}-all-description`;
  /** What the button shows: All, up to two labels, or two labels and how many more ("CORE, BATCH +3"). */
  readonly text = computed(() => {
    if (this.isAll()) return this.allText();
    const total = this.current().length;
    const labels = this.items()
      .filter((o) => this.isTicked(o.value))
      .map((o) => o.label)
      .slice(0, 2);
    const rest = total - labels.length;
    return rest > 0 ? `${labels.join(', ')} ${oporFormat(this.messages().more, { count: rest })}`.trim() : labels.join(', ');
  });
  /** The button's aria-labelledby: what names it, then what is ticked. */
  readonly triggerLabelledBy = computed(() => {
    const ids = this.fc.ariaLabelledBy();
    return ids ? oporIdList(ids, this.valueId) : null;
  });
  /** The button's aria-label when nothing names it by id: its label and what is ticked. */
  readonly triggerLabel = computed(() => {
    if (this.triggerLabelledBy()) return null;
    const own = this.fc.ariaLabel();
    return own ? `${own}, ${this.text()}` : null;
  });
  /** The panel's name: "Choose schemas". */
  readonly panelLabel = computed(() => oporFormat(this.messages().choose, { name: this.fc.ariaLabel() || this.field?.label()?.trim() || this.unitText() }));
  /** The name of the search field: "Search schemas". */
  readonly searchLabel = computed(() => oporFormat(this.searchMessages().labelFor, { name: this.unitText() }));
  /** The hint of All: "12 schemas". */
  readonly countText = computed(() => oporFormat(this.messages().count, { count: this.items().length, unit: this.unitText() }));
  /** The width of the button when it opened, in px: the UI makes the panel at least as wide. */
  readonly minWidth = signal(0);

  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Whether the panel is open, on screen. */
  readonly isShown = this.open.value;
  private readonly template = signal<(() => TemplateRef<unknown> | undefined) | null>(null);
  private readonly typeahead = new OporTypeahead();
  private onChange: (value: T[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  private readonly anchored = oporAnchored({
    open: this.isShown,
    side: () => 'bottom',
    align: () => 'start',
    offset: 4,
    ownInModal: true,
    outside: () => this.close(false),
    template: () => this.template()?.() as TemplateRef<unknown>,
    origin: () => this.trigger(),
    initialFocus: (el) => el.querySelector<HTMLElement>('input'),
    opened: () => {
      this.minWidth.set(this.trigger()?.getBoundingClientRect().width ?? 0);
    },
  });
  /** The layer (attached, leaving, element). */
  readonly layer = this.anchored.layer;
  /** The button, registered by the trigger directive. */
  readonly trigger = this.anchored.trigger;

  /** What the trigger directive points at. */
  readonly target: OporTriggerTarget = {
    isShown: this.isShown,
    panelId: this.panelId,
    trigger: this.trigger,
    show: () => this.show(),
    close: (restoreFocus?: boolean) => this.close(restoreFocus),
  };

  /** The UI component's panel template. Internal. */
  useTemplate(template: () => TemplateRef<unknown> | undefined): void {
    this.template.set(template);
  }

  /** Focuses the button (a click on the Field's label). */
  focus(): void {
    oporFocus(this.trigger());
  }

  /** Whether `value` is ticked (All ticks nothing). */
  isTicked(value: T): boolean {
    return this.current().some((v) => oporSame(v, value, this.compareWith()));
  }

  /** Whether option `index` (-1: All) is ticked, for aria-checked. */
  isChecked(index: number): boolean {
    if (index === OPOR_MULTI_SELECT_ALL) return this.isAll();
    const item = this.items()[index];
    return !!item && this.isTicked(item.value);
  }

  /** Opens the panel with an empty search (emits `isOpenChange`). */
  show(): void {
    if (this.isInactive()) return;
    this.query.set('');
    this.open.set(true);
  }

  /** Closes the panel (emits `isOpenChange`); `restoreFocus` puts focus back on the button. */
  close(restoreFocus = true): void {
    if (!this.isShown()) return;
    this.typeahead.reset();
    this.open.set(false);
    this.onTouched();
    if (restoreFocus) this.anchored.giveBack(true);
  }

  /** Ticks or unticks option `index` (-1: All) as the person would: emits and tells the form. */
  toggle(index: number): void {
    if (this.isInactive()) return;
    let next: T[];
    if (index === OPOR_MULTI_SELECT_ALL) next = [];
    else {
      const item = this.items()[index];
      if (!item || item.disabled) return;
      const ticked = this.isTicked(item.value);
      next = ticked ? this.current().filter((v) => !oporSame(v, item.value, this.compareWith())) : [...this.current(), item.value];
    }
    // The same values (All when it is already All) emit nothing
    if (this.model.set(next)) this.onChange(next);
  }

  /** Keys inside the panel. Internal. */
  onKeydown(event: KeyboardEvent): void {
    const el = this.layer.element();
    if (!el || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
      return;
    }
    if (event.key === 'Tab') {
      if (oporTabOut(event, el, this.anchored.returnTarget())) this.close(false);
      return;
    }
    const search = el.querySelector<HTMLElement>('input');
    const options = Array.from(el.querySelectorAll<HTMLElement>(OPTION));
    const stops = [search, ...options].filter((x): x is HTMLElement => !!x);
    const at = stops.indexOf(event.target as HTMLElement);
    if (at < 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = oporNextIndex(event.key, at, stops.length);
      if (next !== null) oporFocus(stops[next]);
      return;
    }
    // Letters jump between the options while one has focus (in the search field they are typed)
    if (event.target !== search && oporIsTypeaheadKey(event) && (event.key !== ' ' || this.typeahead.isTyping())) {
      const i = this.typeahead.next(
        event.key,
        options.map((o) => o.textContent ?? ''),
        options.indexOf(event.target as HTMLElement),
      );
      if (i >= 0) {
        event.preventDefault();
        oporFocus(options[i]);
      }
    }
  }

  /** Focus left the panel for the page (not for the button). Internal. */
  onFocusout(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (!to || this.layer.element()?.contains(to) || this.trigger()?.contains(to)) return;
    this.close(false);
  }


  writeValue(value: readonly T[] | null | undefined): void {
    this.model.write([...(value ?? [])]);
  }
  registerOnChange(fn: (value: T[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/** The button of a MultiSelect: `<button oporMultiSelectTriggerPrimitive>` inside it. Its id, name and state come from it. */
@Directive({
  selector: 'button[oporMultiSelectTriggerPrimitive]',
  exportAs: 'oporMultiSelectTriggerPrimitive',
  host: {
    type: 'button',
    'aria-haspopup': 'dialog',
    '[attr.id]': 'ms.controlId()',
    '[attr.aria-expanded]': 'ms.isShown()',
    '[attr.aria-controls]': 'ms.isShown() ? ms.panelId : null',
    '[attr.aria-labelledby]': 'ms.triggerLabelledBy()',
    '[attr.aria-label]': 'ms.triggerLabel()',
    '[attr.aria-describedby]': 'ms.ariaDescribedBy()',
    '[attr.aria-invalid]': 'ms.isMarkedInvalid() ? "true" : null',
    '[disabled]': 'ms.isInactive()',
    '(click)': 'behaviour.toggle()',
    '(keydown)': 'behaviour.keydown($event)',
  },
})
export class OporMultiSelectTriggerPrimitive<T = string> {
  protected readonly ms = inject<OporMultiSelectPrimitive<T>>(OporMultiSelectPrimitive);
  protected readonly behaviour = oporTrigger(() => this.ms.target);
}

/** The panel of a MultiSelect, inside its template: a non-modal dialog named "Choose …"; it handles the keys. */
@Directive({
  selector: '[oporMultiSelectPanelPrimitive]',
  exportAs: 'oporMultiSelectPanelPrimitive',
  host: {
    role: 'dialog',
    tabindex: '-1',
    '[attr.id]': 'ms.panelId',
    '[attr.aria-label]': 'ms.panelLabel()',
    '[attr.data-opor-leaving]': 'ms.layer.leaving() ? "" : null',
    '[attr.inert]': 'ms.layer.leaving() ? "" : null',
    '(keydown)': 'ms.onKeydown($event)',
    '(focusout)': 'ms.onFocusout($event)',
  },
})
export class OporMultiSelectPanelPrimitive<T = string> {
  protected readonly ms = inject<OporMultiSelectPrimitive<T>>(OporMultiSelectPrimitive);
}

/**
 * One option of a MultiSelect: `<button [oporMultiSelectOptionPrimitive]="index">` (its index in `items()`, -1 for
 * All). A checkbox: aria-checked, and a click (or Space) ticks it. A disabled option stays focusable (aria-disabled).
 */
@Directive({
  selector: 'button[oporMultiSelectOptionPrimitive]',
  exportAs: 'oporMultiSelectOptionPrimitive',
  host: {
    type: 'button',
    role: 'checkbox',
    '[attr.aria-checked]': 'ms.isChecked(oporMultiSelectOptionPrimitive())',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(click)': 'ms.toggle(oporMultiSelectOptionPrimitive())',
  },
})
export class OporMultiSelectOptionPrimitive<T = string> {
  /** The index of the option in `items()`; -1 for All. */
  readonly oporMultiSelectOptionPrimitive = input.required<number>();
  protected readonly ms = inject<OporMultiSelectPrimitive<T>>(OporMultiSelectPrimitive);
  protected readonly isDisabled = computed(() => !!this.ms.items()[this.oporMultiSelectOptionPrimitive()]?.disabled);

  constructor() {
    oporBlockWhileInactive(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.isDisabled());
  }
}
