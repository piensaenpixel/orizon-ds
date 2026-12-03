import { Directionality } from '@angular/cdk/bidi';
import { Directive, computed, inject, signal } from '@angular/core';
import { oporFocus, oporNextIndex } from './focus';
import { OporSingleChoice } from './single-choice';
import { oporInDocumentOrder } from './order';

/** One item of a roving radio group: its element, its value and whether it is disabled. */
export interface OporRovingItem<T> {
  readonly element: HTMLElement;
  value(): T | undefined;
  isInactive(): boolean;
}

/**
 * A radio group whose options are buttons with a roving Tab stop (OptionGroup, Segmented), on top of OporSingleChoice:
 *
 * - The items register themselves (`register` / `unregister`); they are kept in document order.
 * - One Tab stop (`tabStop()`): the selected item when it is enabled, else the first enabled one.
 * - The arrows move and select, following the reading direction; `orientation` says which arrows (`both` for a grid of
 *   cards, `horizontal` for a row such as Segmented). Home and End go to the first and last enabled item. Disabled
 *   items are skipped. Bind `(keydown)` to `onKeydown($event)` and `(focusout)` to `onFocusout($event)`.
 * - `focus()` moves focus to the Tab stop (a click on a Field's label).
 */
@Directive()
export abstract class OporRovingChoice<T = string, I extends OporRovingItem<T> = OporRovingItem<T>> extends OporSingleChoice<T> {
  /** Which arrow keys move: `both` (a grid), `horizontal` or `vertical`. */
  protected readonly orientation: 'both' | 'horizontal' | 'vertical' = 'both';

  private readonly dir = inject(Directionality, { optional: true });
  private readonly items = signal<readonly I[]>([]);
  /** The enabled items, in document order. */
  protected readonly enabledItems = computed(() => oporInDocumentOrder(this.items()).filter((i) => !i.isInactive()));

  /** The item that takes the Tab stop: the selected one if enabled, else the first enabled one. */
  readonly tabStop = computed<I | null>(() => {
    const enabled = this.enabledItems();
    return enabled.find((i) => this.isChosen(i.value() as T)) ?? enabled[0] ?? null;
  });

  /** Focuses the item that holds the Tab stop. */
  focus(): void {
    const item = this.tabStop();
    if (item) oporFocus(item.element);
  }

  /** @internal Called by each item. */
  register(item: I): void {
    this.items.update((list) => [...list, item]);
  }

  /** @internal */
  unregister(item: I): void {
    this.items.update((list) => list.filter((i) => i !== item));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const enabled = this.enabledItems();
    const from = enabled.findIndex((i) => i.element === event.target);
    if (from < 0) return;
    const to = oporNextIndex(event.key, from, enabled.length, this.orientation, this.dir?.value === 'rtl');
    if (to === null) return;
    event.preventDefault();
    const item = enabled[to];
    oporFocus(item.element);
    const value = item.value();
    if (value !== undefined) this.choose(value);
  }
}
