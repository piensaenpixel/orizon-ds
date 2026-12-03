import { oporFocus, oporNextIndex } from './focus';
import { OporTypeahead, oporIsTypeaheadKey } from './typeahead';

export interface OporRovingFocusOptions {
  /** Which arrows move: `vertical` (a menu), `horizontal` (tabs, a chip row) or `both`. Default `vertical`. */
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** A grid of `columns` (a menu of cards): the arrows move by cell and by row, without wrapping. */
  columns?: number;
  /** Right-to-left: the horizontal arrows swap. */
  rtl?: boolean;
  /** Letters move to the next item that starts with them. */
  typeahead?: OporTypeahead;
}

/**
 * Roving focus without selection, for a list of items that are each a Tab stop in turn (Menu items, Tabs, a chip
 * row): the arrows move focus, wrapping at the ends; Home and End go to the first and last; letters move with the
 * typeahead. Disabled items stay in `items` and stay reachable (APG: they are announced as unavailable). Bind it in
 * `(keydown)`; it returns true when it moved focus (it has called preventDefault). For a choice that also selects
 * (OptionGroup, Segmented) use `OporRovingChoice`.
 */
export function oporRovingFocus(event: KeyboardEvent, items: readonly HTMLElement[], options: OporRovingFocusOptions = {}): boolean {
  if (!items.length || event.defaultPrevented) return false;
  const active = items.findIndex((it) => it === event.target || it.contains(event.target as Node));
  let next: number | null = null;
  if (options.typeahead && oporIsTypeaheadKey(event) && (event.key !== ' ' || options.typeahead.isTyping())) {
    const hit = options.typeahead.next(
      event.key,
      items.map((it) => it.textContent ?? ''),
      active,
    );
    // A Space while typing is part of the text: consumed even with no match, so it never activates the item
    if (hit < 0 && event.key === ' ') {
      event.preventDefault();
      return true;
    }
    next = hit < 0 ? null : hit;
  } else if (options.columns && options.columns > 1) {
    const h = options.rtl ? -1 : 1;
    const step = ({ ArrowRight: h, ArrowLeft: -h, ArrowDown: options.columns, ArrowUp: -options.columns } as Record<string, number>)[event.key];
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else if (step !== undefined) next = Math.max(0, Math.min(items.length - 1, active < 0 ? 0 : active + step));
  } else {
    const orientation = options.orientation ?? 'vertical';
    const back = event.key === 'ArrowUp' || event.key === (options.rtl ? 'ArrowRight' : 'ArrowLeft');
    next = oporNextIndex(event.key, active < 0 ? (back ? 0 : -1) : active, items.length, orientation, !!options.rtl);
  }
  if (next === null) return false;
  event.preventDefault();
  oporFocus(items[next]);
  return true;
}
