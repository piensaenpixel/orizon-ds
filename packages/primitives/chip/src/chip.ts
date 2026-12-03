import { Directionality } from '@angular/cdk/bidi';
import {
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { OporCheckedControl, oporDevWarn, oporFocus, oporFormat, oporIdList, oporInDocumentOrder, oporRovingFocus } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_CHIP_MESSAGES } from './messages';

/** `filter`: a toggle in a filter row (`aria-pressed`). `action`: a button that adds something (a suggestion). */
export type OporChipVariant = 'filter' | 'action';

/** A chip that takes part in a group's roving Tab stop. */
export interface OporChipItem {
  readonly element: HTMLElement;
  /** On: a selected filter, a ticked check. The group's Tab stop starts there. */
  isOn(): boolean;
  /** Cannot take focus (native `disabled`). */
  isUnfocusable(): boolean;
}

/**
 * Headless chip group: a row of chips with one Tab stop (`role="toolbar"`). No template, no styles.
 *
 * - Named by `label` (aria-label) or `labelledBy` (ids); a visible label of the UI's own is given with `useLabelId`.
 *   It warns in development without a name.
 * - The chips inside (filter and action chips, check chips, the remove buttons of tag chips) register themselves. One
 *   of them is the Tab stop: the last one focused, else the first one that is on, else the first. The left and right
 *   arrows (following the reading direction), Home and End move focus; they never select. A chip that cannot take
 *   focus (native `disabled`) is skipped.
 */
@Directive({
  selector: '[oporChipGroupPrimitive]',
  exportAs: 'oporChipGroupPrimitive',
  host: {
    role: 'toolbar',
    '[attr.aria-label]': 'labelId()() ? null : label() || null',
    '[attr.aria-labelledby]': 'labelledByIds()',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
  },
})
export class OporChipGroupPrimitive {
  /** Names the group when nothing labels it by id. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the group. */
  readonly labelledBy = input<string | null | undefined>(undefined);

  private readonly dir = inject(Directionality, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly items = signal<readonly OporChipItem[]>([]);
  private readonly last = signal<OporChipItem | null>(null);
  protected readonly labelId = signal<() => string | null>(() => null);
  protected readonly labelledByIds = computed(() => oporIdList(this.labelId()(), this.labelledBy()));

  /** The chips that can take focus, in document order. */
  readonly focusable = computed(() => oporInDocumentOrder(this.items()).filter((i) => !i.isUnfocusable()));
  /** The chip that takes the Tab stop. */
  readonly tabStop = computed<OporChipItem | null>(() => {
    const items = this.focusable();
    const last = this.last();
    if (last && items.includes(last)) return last;
    return items.find((i) => i.isOn()) ?? items[0] ?? null;
  });
  /** The group element (where a removed chip looks for the next one). */
  readonly element = this.host;

  constructor() {
    afterNextRender(() => {
      if (!this.label() && !this.labelledByIds() && !this.host.getAttribute('aria-label') && !this.host.getAttribute('aria-labelledby')) {
        oporDevWarn('A ChipGroup (role="toolbar") needs a name: give it label or labelledBy.', this.host);
      }
    });
  }

  /** @internal Called by each chip. */
  register(item: OporChipItem): void {
    this.items.update((list) => [...list, item]);
  }

  /** @internal */
  unregister(item: OporChipItem): void {
    this.items.update((list) => list.filter((i) => i !== item));
    if (this.last() === item) this.last.set(null);
  }

  /** @internal The id of the UI's visible label, or null. */
  useLabelId(id: () => string | null): void {
    this.labelId.set(id);
  }

  protected onFocusin(event: FocusEvent): void {
    const item = this.items().find((i) => i.element === event.target);
    if (item) this.last.set(item);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    oporRovingFocus(
      event,
      this.focusable().map((i) => i.element),
      { orientation: 'horizontal', rtl: this.dir?.value === 'rtl' },
    );
  }
}

/** Registers a chip with the group around it, and gives its Tab index. */
function joinGroup(item: OporChipItem): OporChipGroupPrimitive | null {
  const group = inject(OporChipGroupPrimitive, { optional: true });
  if (group) {
    group.register(item);
    inject(DestroyRef).onDestroy(() => group.unregister(item));
  }
  return group;
}

/**
 * Headless chip on a native `<button>`. No template, no styles.
 *
 * - `variant="filter"` (default): a toggle in a filter row; `selected` sets `aria-pressed`. One or several in a row
 *   can be selected; the page decides on click.
 * - `variant="action"`: a button that adds something (a suggestion); no pressed state.
 * - `disabled` is the native attribute. Inside a ChipGroup it takes part in the group's roving Tab stop.
 *
 * `type="button"`, so it never submits a form. `data-selected` and `data-disabled` carry the state for styles and test
 * harnesses.
 */
@Directive({
  selector: 'button[oporChipPrimitive]',
  exportAs: 'oporChipPrimitive',
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'variant() === "filter" ? (selected() ? "true" : "false") : null',
    '[attr.disabled]': 'disabled() ? "" : null',
    '[attr.tabindex]': 'group ? (group.tabStop() === this ? 0 : -1) : null',
    '[attr.data-selected]': 'variant() === "filter" && selected() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
})
export class OporChipPrimitive implements OporChipItem {
  readonly variant = input<OporChipVariant>('filter');
  /** A filter that is on (`aria-pressed="true"`). */
  readonly selected = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  /** The ChipGroup around it, if any. */
  readonly group = joinGroup(this);

  isOn(): boolean {
    return this.variant() === 'filter' && this.selected();
  }

  isUnfocusable(): boolean {
    return this.disabled();
  }
}

/**
 * Headless check chip on a native `<button>`: a selectable chip with a check (`role="checkbox"`); several can be on.
 * No template, no styles.
 *
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean), from `OporCheckedControl`: a value written by the form
 *   does not emit `isCheckedChange`; only the person does. Click, Space and Enter tick it (native button).
 * - Named by its text; `label` (aria-label) or `labelledBy` (ids) when it has none. `describedBy`, `isRequired` and
 *   `isInvalid` set the matching ARIA.
 * - `disabled` (or the form) is the native `disabled`. "Coming soon": `disabled isDisabledInteractive` keeps it in the
 *   tab order with `aria-disabled="true"` and ignores activation.
 * - Inside a ChipGroup it takes part in the group's roving Tab stop.
 *
 * `data-checked` and `data-disabled` carry the state for styles and test harnesses.
 */
@Directive({
  selector: 'button[oporChipCheckPrimitive]',
  exportAs: 'oporChipCheckPrimitive',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporChipCheckPrimitive), multi: true }],
  host: {
    type: 'button',
    role: 'checkbox',
    '[attr.id]': 'id() || null',
    '[attr.aria-checked]': 'checkedState() ? "true" : "false"',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-labelledby]': 'labelledBy() || null',
    '[attr.aria-describedby]': 'describedBy() || null',
    '[attr.aria-invalid]': 'isInvalid() ? "true" : null',
    '[attr.aria-required]': 'isRequired() ? "true" : null',
    '[attr.disabled]': 'isInactive() && !isDisabledInteractive() ? "" : null',
    '[attr.aria-disabled]': 'isInactive() && isDisabledInteractive() ? "true" : null',
    '[attr.tabindex]': 'group ? (group.tabStop() === this ? 0 : -1) : null',
    '[attr.data-checked]': 'checkedState() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class OporChipCheckPrimitive extends OporCheckedControl implements OporChipItem {
  // The inputs, the form plumbing, focus() and the inactive click blocker come from OporCheckedControl
  /** @internal */
  readonly element = this.host;
  /** The ChipGroup around it, if any. */
  readonly group = joinGroup(this);
  // isOn() comes from OporCheckedControl

  isUnfocusable(): boolean {
    return this.isInactive() && !this.isDisabledInteractive();
  }
}

/**
 * Headless remove button of a chip (a recipient, a picked value), on a native `<button>` inside the chip. No template,
 * no styles.
 *
 * - Named "Remove {text}" from OporI18n, where `text` is the chip's text (the UI passes it), or `label` when the text
 *   is not plain. Render the name's `lang` with `langAttribute()` when it is the library's string.
 * - A click emits `removed`; the page removes the chip. Focus then goes to the next remove button in the row, else the
 *   previous one, else to `focusAfter` (the field that adds chips), so it never falls to the page. The row is the
 *   ChipGroup around it, else the parent of the chip.
 * - Inside a ChipGroup it takes part in the group's roving Tab stop.
 */
@Directive({
  selector: 'button[oporChipRemovePrimitive]',
  exportAs: 'oporChipRemovePrimitive',
  host: {
    type: 'button',
    'data-opor-chip-remove': '',
    '[attr.aria-label]': 'name()',
    '[attr.lang]': 'langAttribute()',
    '[attr.tabindex]': 'group ? (group.tabStop() === this ? 0 : -1) : null',
    '(click)': 'remove()',
  },
})
export class OporChipRemovePrimitive implements OporChipItem {
  /** The chip's text, for the name "Remove {text}". */
  readonly text = input<string | null | undefined>(undefined);
  /** The whole name, when the chip's text is not plain. */
  readonly label = input<string | null | undefined>(undefined);
  /** Where focus goes when this was the last chip of the row. */
  readonly focusAfter = input<HTMLElement | { focus(): void } | null | undefined>(undefined);
  /** The person pressed it: remove the chip. */
  readonly removed = output<void>();

  private readonly i18n = inject(OporI18n);
  // The app-level injector: the removal usually destroys this button, and its own render hooks with it
  private readonly injector = inject(EnvironmentInjector);
  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  /** The ChipGroup around it, if any. */
  readonly group = joinGroup(this);

  /** The accessible name. */
  readonly name = computed(() => {
    const label = this.label()?.trim();
    if (label) return label;
    const text = this.text()?.trim();
    const messages = this.i18n.messages()[OPOR_CHIP_MESSAGES];
    return text ? oporFormat(messages.remove, { label: text }) : messages.removeUnnamed;
  });
  /** `lang` for the name, only when it is the library's string in another language than the page's. */
  readonly langAttribute = computed(() => (this.label()?.trim() ? null : this.i18n.langAttribute()));

  isOn(): boolean {
    return false;
  }

  isUnfocusable(): boolean {
    return false;
  }

  /** Emits `removed` and moves focus to the next remove button of the row, as a click does. */
  remove(): void {
    const row = this.group?.element ?? this.element.parentElement?.parentElement;
    const all = Array.from(row?.querySelectorAll<HTMLElement>('[data-opor-chip-remove]') ?? []);
    const i = all.indexOf(this.element);
    const next = all[i + 1] ?? all[i - 1];
    this.removed.emit();
    afterNextRender(
      () => {
        if (this.element.isConnected) return;
        const to = next?.isConnected ? next : this.focusAfter();
        if (to instanceof HTMLElement) oporFocus(to);
        else to?.focus();
      },
      { injector: this.injector },
    );
  }
}
