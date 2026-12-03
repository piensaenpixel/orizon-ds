import {
  DOCUMENT,
  Directive,
  type TemplateRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  OPOR_FIELD_CONTROL,
  type OporFieldControl,
  type OporOptionItem,
  type OporOptions,
  OporSingleChoice,
  OporTypeahead,
  oporFocus,
  oporId,
  oporLayer,
  oporIsTypeaheadKey,
  oporOptionItems,
  oporOwnInModal,
  oporTwoWay,
} from '@opor/primitives/core';
import { oporFieldControl } from '@opor/primitives/field';

/** One option of a Select. Plain strings (or numbers) work too: the value is also the label. */
export type OporSelectOption<T = string> = OporOptionItem<T>;

/** The space between the button and the list, and between the list and the edge of the window. */
const GAP = 4;
const EDGE = 8;
/** The tallest the list gets, in px. Option rows are measured once the list has rendered. */
const MAX_HEIGHT = 320;

/**
 * Headless Select: a select-only combobox (W3C APG), with its listbox in a CDK overlay. The host is the combobox: an
 * element that takes focus itself (`tabindex`, `aria-disabled`; inside a Field it points at the label with
 * aria-labelledby), or a native `<button>` (native disabled, labelled with `<label for>`). Focus never leaves it; the
 * highlighted option is `aria-activedescendant`. No styles: `OporSelect` (`opor-select`) draws it.
 *
 * - `options`: strings, numbers or `{ value, label, disabled?, hint? }`. A form control: `[(value)]`, `formControlName`
 *   or `ngModel`. A value written by the form does not emit `valueChange`; only a pick does.
 * - `compareWith` tells two values apart (objects from an API). By default: the same value, or two primitives that
 *   print the same (5 and "5").
 * - Name it like every single-choice control: inside a Field the label names it (a click on the label focuses it);
 *   elsewhere `label` (aria-label) or `labelledBy` (ids, and it may change).
 * - `[(isOpen)]`: bound true it opens once it can, even before the list template exists; the person opening or closing
 *   it emits `isOpenChange`. `isShown()` is whether the list is on screen. `closed` is deprecated.
 * - The options may change while the list is open: the highlight stays on a real option (or the list closes when none
 *   is left), so `aria-activedescendant` never points at a missing one.
 * - Inside an open `aria-modal` dialog the listbox, rendered at the end of the page, is added to the dialog's
 *   `aria-owns` while it is open, so screen readers can reach it.
 * - The list is the template in `listbox` (or the one the UI component gives with `useTemplate`). Render it with
 *   `[oporSelectListboxPrimitive]="select"` and each option with `[oporSelectOptionPrimitive]="index"`.
 *
 * Keyboard. Closed: Enter, Space, Alt+Down, Down and Up open it on the selected option (they never change the value
 * while closed); Home / End open it on the first / last option; typing a letter opens it on the first match. Open: Up,
 * Down, Home, End, Page Up and Page Down move (skipping disabled options, no wrap); typing jumps (type-ahead, the same
 * letter again cycles); Enter or Space picks and closes; Escape and Alt+Up close without changing; Tab closes without
 * changing and moves on. A click outside closes it. The list opens upward when it does not fit below and there is more
 * room above.
 */
@Directive({
  selector: '[oporSelectPrimitive]',
  exportAs: 'oporSelectPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporSelectPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporSelectPrimitive) },
  ],
  host: {
    role: 'combobox',
    'aria-haspopup': 'listbox',
    '[attr.type]': 'isNativeButton ? "button" : null',
    '[attr.tabindex]': 'isNativeButton ? null : isInactive() ? -1 : 0',
    '[attr.id]': 'controlId()',
    '[attr.aria-expanded]': 'isShown()',
    '[attr.aria-controls]': 'isShown() ? listId : null',
    '[attr.aria-activedescendant]': 'isShown() && active() >= 0 ? optionId(active()) : null',
    '[attr.aria-label]': 'fc.ariaLabel()',
    '[attr.aria-labelledby]': 'fc.ariaLabelledBy()',
    '[attr.aria-describedby]': 'fc.ariaDescribedBy()',
    '[attr.aria-invalid]': 'isMarkedInvalid() ? "true" : null',
    '[attr.aria-required]': 'fc.ariaRequired()',
    '[attr.disabled]': 'isNativeButton && isInactive() ? "" : null',
    '[attr.aria-disabled]': '!isNativeButton && isInactive() ? "true" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
    '[attr.data-open]': 'isShown() ? "" : null',
    '[attr.data-placeholder]': 'currentOption() ? null : ""',
    '(keydown)': 'onKeydown($event)',
    '(keyup)': 'onKeyup($event)',
    '(click)': 'onClick()',
    '(focusout)': 'onFocusout($event)',
  },
})
export class OporSelectPrimitive<T = string> extends OporSingleChoice<T> implements OporFieldControl {
  // value, compareWith, disabled, isInactive, chosen and the form plumbing come from OporSingleChoice
  readonly options = input.required<OporOptions<T>>();
  /** Names it when nothing labels it by id (aria-label). */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it, besides the Field's label (aria-labelledby). */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** Sets aria-required (the form does the checking). */
  readonly isRequired = input(false, { transform: booleanAttribute });
  /** Marks it invalid outside a Field (inside one, the Field's error does). */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);
  /** The template of the list, rendered into a CDK overlay while it is open. */
  readonly listbox = input<TemplateRef<unknown> | undefined>(undefined);
  /** Whether the list is open: `[(isOpen)]`. Bound true, it opens once it can (enabled, with options). */
  readonly isOpen = input(false, { transform: booleanAttribute });
  /** The person opened or closed the list (a pick, Escape, Tab, a click outside close it). */
  readonly isOpenChange = output<boolean>();
  /**
   * The list closed (a pick, Escape, Tab, a click outside).
   * @deprecated Use `isOpenChange` (false when it closes).
   */
  readonly closed = output<void>();

  private readonly doc = inject(DOCUMENT);
  private readonly host = this.hostElement;

  /** On a native `<button>` (native disabled, `<label for>`); otherwise the host takes focus with tabindex. */
  readonly isNativeButton = this.host.tagName === 'BUTTON';
  protected readonly fc = oporFieldControl({
    prefix: 'opor-select',
    // A `<button>` is labelled with `<label for>`; any other element points at the Field's label
    labelling: this.isNativeButton ? 'for' : 'labelledby',
    name: 'A Select',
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
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  private readonly uid = oporId('opor-select-list');
  readonly listId = this.uid;

  /** The options as `{ value, label }`. */
  readonly items = computed(() => oporOptionItems<T>(this.options()));
  /** The index of the option that matches the value, or -1. */
  readonly selected = computed(() => this.items().findIndex((o) => this.isChosen(o.value)));
  /** The option that matches the value, or null (show the placeholder). */
  readonly currentOption = computed<OporSelectOption<T> | null>(() => this.items()[this.selected()] ?? null);

  private readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
  private readonly rendered = signal(false);
  /** Whether the list is on screen. Open it with `show()` or `[isOpen]`, close it with `close()`. */
  readonly isShown = this.rendered.asReadonly();
  /** The highlighted option (aria-activedescendant), or -1. */
  readonly active = signal(-1);
  /** The last move came from the keyboard (draw the highlight as a ring). */
  readonly isKeyboard = signal(false);
  /** The list is at least as wide as the button, and fits in the window. */
  readonly minWidth = signal(0);
  readonly maxHeight = signal(MAX_HEIGHT);
  private readonly up = signal(false);
  /** The height of one option row, measured once the list has rendered (0 until then). */
  private rowHeight = 0;
  private releaseOwn: () => void = () => undefined;
  private readonly ownTemplate = signal<(() => TemplateRef<unknown> | undefined) | null>(null);
  private readonly template = computed(() => this.listbox() ?? this.ownTemplate()?.());
  private readonly typeahead = new OporTypeahead();

  /** The list's layer: below the button, or above it; never flipped by the CDK (`openAt` picks the side). */
  readonly layer = oporLayer({
    side: () => (this.up() ? 'top' : 'bottom'),
    align: () => 'start',
    offset: GAP,
    flip: () => false,
    outside: () => this.close(),
  });

  constructor() {
    super();
    // Keep the highlighted option in view, and measure a row for the next opening and for Page Up / Down
    afterRenderEffect(() => {
      const i = this.active();
      if (!this.isShown() || i < 0) return;
      const option = this.doc.getElementById(this.optionId(i));
      if (option?.offsetHeight) this.rowHeight = option.offsetHeight;
      option?.scrollIntoView?.({ block: 'nearest' });
    });
    // A bound isOpen opens the list once it can (enabled, with options and a template), or closes it
    effect(() => {
      const want = this.open.value();
      const ready = want && !this.isInactive() && this.items().length > 0 && !!this.template();
      untracked(() => {
        if (!want) this.close();
        else if (ready && !this.isShown()) this.openAt(undefined, false);
      });
    });
    // The options changed: keep the highlight on a real, enabled option, or close when there is none
    effect(() => {
      const items = this.items();
      untracked(() => {
        if (!this.isShown()) return;
        if (!items.length) return this.close();
        if (!this.enabled(this.active())) this.active.set(this.enabled(this.selected()) ? this.selected() : this.firstEnabled());
      });
    });
  }

  /** The height of one row: measured, else the combobox's own (the rows are as tall as a field). */
  private row(): number {
    return this.rowHeight || this.host.getBoundingClientRect().height || 32;
  }

  /** The id of option `i` (for aria-activedescendant). */
  optionId(i: number): string {
    return `${this.uid}-option-${i}`;
  }

  /** The listbox is named like the combobox: what labels it by id, else its label. */
  listLabelledBy(): string | null {
    return this.fc.ariaLabelledBy() || (this.field?.label() ? this.field.labelId : null);
  }
  listLabel(): string | null {
    return this.listLabelledBy() ? null : this.fc.ariaLabel();
  }

  /** The UI component's own list template (instead of the `listbox` input). Internal. */
  useTemplate(template: () => TemplateRef<unknown> | undefined): void {
    this.ownTemplate.set(template);
  }

  /** Focuses the combobox. */
  focus(): void {
    oporFocus(this.host);
  }

  private enabled = (i: number) => i >= 0 && i < this.items().length && !this.items()[i].disabled;
  private firstEnabled = () => this.items().findIndex((o) => !o.disabled);
  private lastEnabled = () => {
    const items = this.items();
    for (let i = items.length - 1; i >= 0; i--) if (!items[i].disabled) return i;
    return -1;
  };
  // Step from i by dir, skipping disabled options; stays put at the ends (no wrap, as the native select)
  private step(i: number, dir: number, count = 1): number {
    let to = i;
    for (let k = i + dir, n = 0; k >= 0 && k < this.items().length && n < count; k += dir) {
      if (this.enabled(k)) {
        to = k;
        n++;
      }
    }
    return to < 0 ? (dir > 0 ? this.firstEnabled() : this.lastEnabled()) : to;
  }

  /** Opens the list on the selected option (as the keyboard does). */
  show(): void {
    this.openAt();
  }

  private openAt(at = this.enabled(this.selected()) ? this.selected() : this.firstEnabled(), viaKeyboard = true): void {
    const template = this.template();
    if (this.isInactive() || !this.items().length || !template) return;
    this.active.set(at);
    this.isKeyboard.set(viaKeyboard);
    if (this.isShown()) return;
    // Below, or above when it does not fit below and there is more room above
    const r = this.host.getBoundingClientRect();
    const row = this.row();
    const natural = this.items().length * row + EDGE;
    const below = (this.doc.defaultView?.innerHeight ?? 0) - r.bottom - GAP - EDGE;
    const above = r.top - GAP - EDGE;
    const up = natural > below && above > below;
    this.up.set(up);
    this.maxHeight.set(Math.max(row * 3, Math.min(MAX_HEIGHT, up ? above : below)));
    this.minWidth.set(r.width);
    this.rendered.set(true);
    this.open.set(true);
    this.layer.attach(this.host, template);
    this.releaseOwn = oporOwnInModal(this.host, this.listId);
  }

  /** Closes the list without changing the value (emits `isOpenChange(false)` and `closed`). */
  close(): void {
    if (!this.isShown()) return;
    this.rendered.set(false);
    this.open.set(false);
    this.typeahead.reset();
    this.releaseOwn();
    this.releaseOwn = () => undefined;
    this.layer.detach();
    this.closed.emit();
  }

  /** Picks option `i`: closes the list, keeps focus on the button and, when it changed, emits and tells the form. */
  pick(i: number): void {
    if (!this.enabled(i)) return;
    this.close();
    this.focus();
    this.choose(this.items()[i].value);
  }

  /** The pointer is over option `i`: highlight it (and leave the keyboard ring). */
  hover(i: number): void {
    if (this.enabled(i) && (this.active() !== i || this.isKeyboard())) {
      this.active.set(i);
      this.isKeyboard.set(false);
    }
  }

  /** Whether option `i` can be picked. */
  isEnabled(i: number): boolean {
    return this.enabled(i);
  }

  // Type-ahead: letters typed within half a second build a prefix; the same letter again cycles through its matches
  private match(key: string, from: number): number {
    return this.typeahead.next(
      key,
      this.items().map((item) => item.label),
      from,
      (i) => this.enabled(i),
    );
  }

  protected onClick(): void {
    if (this.isShown()) this.close();
    else this.openAt(undefined, false);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isInactive()) return;
    const k = e.key;
    if (!this.isShown()) {
      if (k === 'Enter' || k === ' ' || k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        this.openAt();
      } else if (k === 'Home') {
        e.preventDefault();
        this.openAt(this.firstEnabled());
      } else if (k === 'End') {
        e.preventDefault();
        this.openAt(this.lastEnabled());
      } else if (oporIsTypeaheadKey(e)) {
        const i = this.match(k, this.enabled(this.selected()) ? this.selected() : -1);
        if (i >= 0) {
          e.preventDefault();
          this.openAt(i);
        }
      }
      return;
    }
    this.isKeyboard.set(true);
    if (k === 'Escape' || (k === 'ArrowUp' && e.altKey)) {
      e.preventDefault();
      e.stopPropagation();
      this.close();
      return;
    }
    if (k === 'Tab') {
      this.close();
      return;
    }
    const active = this.active();
    // Space while typing a prefix is part of it ("last w…")
    if (k === ' ' && this.typeahead.isTyping()) {
      e.preventDefault();
      const i = this.match(k, active);
      if (i >= 0) this.active.set(i);
      return;
    }
    if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      this.pick(active);
      return;
    }
    const page = Math.max(1, Math.floor(this.maxHeight() / this.row()) - 1);
    const moves: Record<string, () => number> = {
      ArrowDown: () => this.step(active, 1),
      ArrowUp: () => this.step(active, -1),
      Home: this.firstEnabled,
      End: this.lastEnabled,
      PageDown: () => this.step(active, 1, page),
      PageUp: () => this.step(active, -1, page),
    };
    if (moves[k]) {
      e.preventDefault();
      this.active.set(moves[k]());
      return;
    }
    if (oporIsTypeaheadKey(e)) {
      e.preventDefault();
      const i = this.match(k, active);
      if (i >= 0) this.active.set(i);
    }
  }

  // Firefox clicks a native <button> on the keyup of Space even when its keydown was handled: that click would close
  // the list the keydown just opened
  protected onKeyup(e: KeyboardEvent): void {
    if (e.key === ' ' && this.isNativeButton) e.preventDefault();
  }
}

/**
 * The listbox of a Select, inside its list template: `<div [oporSelectListboxPrimitive]="select">`. Role, id and name
 * come from the Select; a press inside keeps focus on the button; while it plays its exit it is inert.
 */
@Directive({
  selector: '[oporSelectListboxPrimitive]',
  exportAs: 'oporSelectListboxPrimitive',
  host: {
    role: 'listbox',
    tabindex: '-1',
    '[attr.id]': 'oporSelectListboxPrimitive().listId',
    '[attr.aria-labelledby]': 'oporSelectListboxPrimitive().listLabelledBy()',
    '[attr.aria-label]': 'oporSelectListboxPrimitive().listLabel()',
    '[attr.data-keyboard]': 'oporSelectListboxPrimitive().isKeyboard() ? "" : null',
    '[attr.data-opor-leaving]': 'oporSelectListboxPrimitive().layer.leaving() ? "" : null',
    '[attr.inert]': 'oporSelectListboxPrimitive().layer.leaving() ? "" : null',
    '[style.min-width.px]': 'oporSelectListboxPrimitive().minWidth()',
    '[style.max-height.px]': 'oporSelectListboxPrimitive().maxHeight()',
    '(mousedown)': '$event.preventDefault()',
  },
})
export class OporSelectListboxPrimitive<T = string> {
  /** The Select this list belongs to. */
  readonly oporSelectListboxPrimitive = input.required<OporSelectPrimitive<T>>();
}

/**
 * One option of a Select's listbox: `<div [oporSelectOptionPrimitive]="index">`, inside the listbox. The pointer
 * highlights and picks it; the keyboard stays on the button.
 */
@Directive({
  selector: '[oporSelectOptionPrimitive]',
  exportAs: 'oporSelectOptionPrimitive',
  host: {
    role: 'option',
    '[attr.id]': 'select().optionId(oporSelectOptionPrimitive())',
    '[attr.aria-selected]': 'isSelected()',
    '[attr.aria-disabled]': 'isEnabled() ? null : "true"',
    '[attr.data-selected]': 'isSelected() ? "" : null',
    '[attr.data-active]': 'isActive() ? "" : null',
    '[attr.data-disabled]': 'isEnabled() ? null : ""',
    '(mousemove)': 'select().hover(oporSelectOptionPrimitive())',
    '(click)': 'select().pick(oporSelectOptionPrimitive())',
  },
})
export class OporSelectOptionPrimitive<T = string> {
  /** The index of the option in the Select's `items()`. */
  readonly oporSelectOptionPrimitive = input.required<number>();
  private readonly listbox = inject<OporSelectListboxPrimitive<T>>(OporSelectListboxPrimitive);
  /** The Select this option belongs to. */
  readonly select = computed(() => this.listbox.oporSelectListboxPrimitive());
  readonly isSelected = computed(() => this.oporSelectOptionPrimitive() === this.select().selected());
  readonly isActive = computed(() => this.oporSelectOptionPrimitive() === this.select().active());
  readonly isEnabled = computed(() => this.select().isEnabled(this.oporSelectOptionPrimitive()));
}
