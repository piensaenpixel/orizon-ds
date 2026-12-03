import {
  Directive,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OPOR_FIELD_CONTROL, type OporFieldControl, type OporOptionItem, OporSingleChoice, oporFocus, oporIdList, oporTwoWay } from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_PRESET_SELECT_MESSAGES } from './messages';

const NONE = Symbol('none');

/** The value of the "Custom…" option in the list. */
export const OPOR_PRESET_CUSTOM = '__opor-custom';

/**
 * Headless PresetSelect: the usual values of a setting plus "Custom…", which opens a free field. It builds on Select:
 * the UI component renders an `opor-select` with `choices()` and, while `isCustom()`, a free `<input>`; this directive
 * holds the value, the form plumbing, the names and the open state of the list. No styles: `OporPresetSelect`
 * (`opor-preset-select`) draws it.
 *
 * - `presets`: the usual values (numbers or strings). The value is one of them, or anything typed in the free field (a
 *   number when the presets are numbers and the text is one). Without `presets` it is only the free field.
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. A value written by the form or bound to `value` does
 *   not emit; picking a preset and typing do. A value that is not a preset shows the free field.
 * - Name it like every field control: inside a Field the label names the list and the free field ("Custom" is added to
 *   the free field's name); elsewhere `label` or `labelledBy`.
 * - `[(isOpen)]`: whether the list is open. Escape, a click outside, Tab and a pick emit `isOpenChange(false)`.
 */
@Directive({
  selector: '[oporPresetSelectPrimitive]',
  exportAs: 'oporPresetSelectPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporPresetSelectPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporPresetSelectPrimitive) },
  ],
  host: {
    // The name and the ids belong to the list button and the free field inside, not to this wrapper
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.data-custom]': 'isCustom() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(focusout)': 'onFocusout($event)',
  },
})
export class OporPresetSelectPrimitive<T extends string | number = number> extends OporSingleChoice<T | string> implements OporFieldControl {
  // value, compareWith, disabled, isInactive, chosen and the form plumbing come from OporSingleChoice
  /** The usual values. Without them it is only the free field. */
  readonly presets = input<readonly T[] | null | undefined>(undefined);
  /** Names it when nothing labels it by id ("Days"). */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it, besides the Field's label. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly isRequired = input(false, { transform: booleanAttribute });
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** The id of the list button (or of the free field, without presets). */
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();

  private readonly i18n = inject(OporI18n);
  private readonly injector = inject(Injector);
  /** PresetSelect's strings in the current language (custom, customName). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_PRESET_SELECT_MESSAGES]);
  /** `lang` for its strings, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;
  protected readonly fc = oporFieldControl({
    prefix: 'opor-preset-select',
    labelling: 'labelledby',
    name: 'A PresetSelect',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: this.isInvalid,
    isRequired: this.isRequired,
    label: this.label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  readonly ariaLabel = this.fc.ariaLabel;
  readonly ariaLabelledBy = this.fc.ariaLabelledBy;
  readonly ariaDescribedBy = this.fc.ariaDescribedBy;
  readonly ariaRequired = this.fc.ariaRequired;
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  /** The id of the hidden "Custom" text that names the free field with the label. */
  readonly customId = `${this.controlId()}-custom`;
  /** The id of the free field. */
  readonly freeId = computed(() => (this.presets() ? `${this.controlId()}-free` : this.controlId()));

  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Whether the list is open, on screen. */
  readonly isShown = this.open.value;

  private readonly isPreset = (v: unknown) => !!this.presets()?.some((p) => String(p) === String(v));
  /**
   * The free field is shown: the value is not a preset, or the person picked "Custom…". A new `value` or new presets
   * decide again; the person typing a preset in the free field keeps it open.
   */
  readonly isCustom = linkedSignal<readonly [unknown, unknown], boolean>({
    source: () => [this.value(), this.presets()] as const,
    computation: (source, previous) => {
      // The person's own value coming back through [(value)] decides nothing
      if (previous && previous.source[1] === source[1] && this.personValue !== NONE && String(source[0]) === String(this.personValue)) return previous.value;
      return !this.isPreset(untracked(this.chosen));
    },
  });
  /** What the person last chose or typed (NONE once the value comes from the form). */
  private personValue: unknown = NONE;
  /** The options of the list: the presets (numbers formatted for the language) and "Custom…". */
  readonly choices = computed<OporOptionItem<string>[]>(() => {
    const format = new Intl.NumberFormat(this.i18n.lang());
    return [
      ...(this.presets() ?? []).map((p) => ({ value: String(p), label: typeof p === 'number' ? format.format(p) : String(p) })),
      { value: OPOR_PRESET_CUSTOM, label: this.messages().custom },
    ];
  });
  /** The value of the list: the preset, or "Custom…". */
  readonly listValue = computed(() => (this.isCustom() ? OPOR_PRESET_CUSTOM : String(this.chosen() ?? '')));
  /** The text of the free field. */
  readonly freeText = computed(() => (this.chosen() == null ? '' : String(this.chosen())));
  /** The free field's aria-labelledby: what names the control, then "Custom". */
  readonly freeLabelledBy = computed(() => {
    const ids = this.ariaLabelledBy();
    if (!ids) return null;
    return this.presets() ? oporIdList(ids, this.customId) : ids;
  });
  /** The free field's aria-label, when nothing names it by id ("Custom days"). */
  readonly freeLabel = computed(() => {
    if (this.freeLabelledBy()) return null;
    const own = this.ariaLabel();
    return this.presets() ? [this.messages().customName, own?.toLowerCase()].filter(Boolean).join(' ') : own;
  });

  private readonly listButton = signal<HTMLElement | null>(null);
  private readonly freeInput = signal<HTMLInputElement | null>(null);

  /** Focuses the list button, or the free field without presets (a click on the Field's label). */
  focus(): void {
    oporFocus(this.presets() ? this.listButton() : this.freeInput());
  }

  /** @internal The UI's list button and free field. */
  register(listButton: HTMLElement | null, freeInput: HTMLInputElement | null): void {
    this.listButton.set(listButton);
    this.freeInput.set(freeInput);
  }

  /** @internal The list's value changed (a pick): a preset is chosen; "Custom…" opens the free field and focuses it. */
  pick(value: string): void {
    if (value === OPOR_PRESET_CUSTOM) {
      this.isCustom.set(true);
      afterNextRender(() => oporFocus(this.freeInput()), { injector: this.injector });
      return;
    }
    const preset = this.presets()?.find((p) => String(p) === value);
    if (preset === undefined) return;
    this.personValue = preset;
    this.isCustom.set(false);
    this.choose(preset);
  }

  /** @internal The person typed in the free field: a number when the presets are numbers and the text is one. */
  typed(raw: string): void {
    const numeric = typeof this.presets()?.[0] === 'number' && raw.trim() !== '' && !Number.isNaN(Number(raw));
    const value = numeric ? (Number(raw) as T) : raw;
    this.personValue = value;
    this.choose(value);
  }

  /** @internal The list opened or closed (the inner Select). */
  setOpen(open: boolean): void {
    this.open.set(open);
  }

  override writeValue(value: T | string | null | undefined): void {
    this.personValue = NONE;
    super.writeValue(value);
    this.isCustom.set(!this.isPreset(value));
  }
}
