import { Directive, computed, input, linkedSignal, output } from '@angular/core';
import { OPOR_SEARCH_MESSAGES, oporAnnounceCount, oporId, oporTwoWay } from '@opor/primitives/core';
import { OporDialogSurface } from '@opor/primitives/core';
import { OPOR_COMMAND_PALETTE_MESSAGES } from './messages';

/** One result of the palette. */
export interface OporCommandItem {
  id: string;
  label: string;
  /** Grey text after the label ("Indexes", "Every day 06:00"). */
  meta?: string;
  /** Shown but not available: it cannot be picked and the arrows skip it. */
  isDisabled?: boolean;
}

/** A group of results under a title. Groups with no items are not shown. */
export interface OporCommandGroup {
  title: string;
  items: readonly OporCommandItem[];
}

/**
 * Headless CommandPalette: the ⌘K search over everything, a modal dialog with a field that is a combobox over a
 * listbox of results in groups. See `OporDialogSurface` for the open state.
 *
 * - `[(query)]`: filter `groups` yourself as the query changes. Up and Down move the active result
 *   (`aria-activedescendant`, focus stays in the field; the arrows skip disabled ones), Enter or a click picks it:
 *   `itemSelect` emits the item and the palette closes (`isOpenChange(false)`). Escape and the backdrop close it.
 * - The active result goes back to the first one when the query changes or it opens. When `groups` change under it
 *   (results that arrive later), it stays where it is, kept inside the list.
 * - `label` names the dialog, the field and the list ("Search" from OporI18n by default); `placeholder` likewise.
 * - The number of results is announced once typing pauses (`oporAnnounceCount`), not on every keystroke and not when
 *   it opens.
 * - Its `target` is an `OporOpenState`, so a SearchTrigger points at it with `[controls]`.
 */
@Directive({
  selector: '[oporCommandPalettePrimitive]',
  exportAs: 'oporCommandPalettePrimitive',
})
export class OporCommandPalettePrimitive extends OporDialogSurface {
  readonly groups = input<readonly OporCommandGroup[]>([]);
  readonly query = input('');
  readonly queryChange = output<string>();
  /** The field's placeholder. Default: "Search…" from OporI18n. */
  readonly placeholder = input<string | null | undefined>(undefined);
  /** A result was picked (Enter or a click). The palette closes. */
  readonly itemSelect = output<OporCommandItem>();

  private readonly queryState = oporTwoWay(this.query, this.queryChange);
  /** The query shown in the field. */
  readonly currentQuery = this.queryState.value;
  /** The id of the listbox. */
  readonly listId = oporId('opor-command-list');

  private readonly search = computed(() => this.i18n.messages()[OPOR_SEARCH_MESSAGES]);
  /** The palette's own strings (the key hints). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_COMMAND_PALETTE_MESSAGES]);
  /** The name of the dialog, the field and the list. */
  readonly name = computed(() => this.label()?.trim() || this.search().label);
  /** `lang` for the name, only when it is the library's string in another language than the page's. */
  readonly nameLang = computed(() => (this.label()?.trim() ? null : this.i18n.langAttribute()));
  readonly placeholderText = computed(() => this.placeholder()?.trim() || this.search().placeholder);
  /** Shown when nothing matches. */
  readonly noResultsText = computed(() => this.search().noResults);

  /** The groups that have results. */
  readonly visibleGroups = computed(() => this.groups().filter((g) => g.items.length > 0));
  /** Every result, in order. */
  readonly items = computed(() => this.visibleGroups().flatMap((g) => g.items));
  private readonly positions = computed(() => new Map(this.items().map((it, i) => [it, i] as const)));
  private readonly firstEnabled = computed(() => this.items().findIndex((it) => !it.isDisabled));
  /** The active result as picked (-1 with none). Back to the first one when the query changes or it opens. */
  private readonly picked = linkedSignal({ source: () => [this.currentQuery(), this.isShown()] as const, computation: () => this.firstEnabled() });
  /** The index of the active result (-1 with none), always inside the list: the last one when the list got shorter. */
  readonly active = computed(() => {
    const n = this.items().length;
    const i = this.picked();
    if (!n) return -1;
    if (i < 0) return this.firstEnabled();
    return Math.min(i, n - 1);
  });
  /** The id of the active result, for `aria-activedescendant`. */
  readonly activeId = computed(() => (this.active() >= 0 && this.items()[this.active()] ? this.optionId(this.active()) : null));

  protected readonly ariaLabelledBy = computed<string | null>(() => null);
  protected readonly ariaLabel = computed<string | null>(() => this.name());

  constructor() {
    super();
    oporAnnounceCount({
      count: () => this.items().length,
      query: () => this.currentQuery(),
      isShown: () => this.isShown(),
      from: () => this.dialog.container(),
    });
  }

  /** The place of a result in the list (for its id). */
  indexOf(item: OporCommandItem): number {
    return this.positions().get(item) ?? -1;
  }

  /** The id of the result at `index`. */
  optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  /** The person typed in the field. */
  setQuery(value: string): void {
    this.queryState.set(value);
  }

  /** The pointer is over a result. */
  hover(index: number): void {
    if (!this.items()[index]?.isDisabled) this.picked.set(index);
  }

  /** Picks a result as the person did: emits `itemSelect` and closes. Disabled results do nothing. */
  pick(item: OporCommandItem | undefined): void {
    if (!item || item.isDisabled) return;
    this.itemSelect.emit(item);
    this.close();
  }

  /** The field's keys: Up and Down move, Enter picks. */
  keydown(event: KeyboardEvent): void {
    const items = this.items();
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step) {
      event.preventDefault();
      for (let i = this.active() + step; i >= 0 && i < items.length; i += step) {
        if (!items[i].isDisabled) {
          this.picked.set(i);
          return;
        }
      }
      return;
    }
    if (event.key === 'Enter' && !event.isComposing) {
      const item = items[this.active()];
      if (!item) return;
      event.preventDefault();
      this.pick(item);
    }
  }
}
