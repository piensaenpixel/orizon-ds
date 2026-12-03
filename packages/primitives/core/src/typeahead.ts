/** Letters typed within this many ms build one type-ahead prefix. */
export const OPOR_TYPEAHEAD_MS = 500;

/** Whether a key press types a character (no Ctrl, Cmd or Alt). Space counts only while a prefix is being typed. */
export function oporIsTypeaheadKey(event: KeyboardEvent): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/**
 * Type-ahead for a list (Select, Menu, a listbox, MultiSelect): letters typed within half a second build a prefix
 * that moves to the next item whose label starts with it; the same letter again cycles through the items that start
 * with it. Case and surrounding spaces are ignored. One instance per list.
 */
export class OporTypeahead {
  private text = '';
  private at = 0;

  /**
   * The index of the item to move to after typing `key`, or -1 when nothing matches. `from` is the current index (-1
   * when none); `labels` the items' visible text; `isEnabled` skips items (all count by default: a menu's disabled
   * items stay reachable).
   */
  next(key: string, labels: readonly string[], from: number, isEnabled: (index: number) => boolean = () => true): number {
    const now = Date.now();
    this.text = now - this.at > OPOR_TYPEAHEAD_MS ? key : this.text + key;
    this.at = now;
    const q = this.text.toLowerCase();
    const cycling = q.length > 1 && q.split('').every((c) => c === q[0]);
    const prefix = cycling ? q[0] : q;
    const start = cycling || q.length === 1 ? from + 1 : from;
    const n = labels.length;
    for (let k = 0; k < n; k++) {
      const i = (((start + k) % n) + n) % n;
      if (isEnabled(i) && labels[i].trim().toLowerCase().startsWith(prefix)) return i;
    }
    return -1;
  }

  /** A prefix is being typed (a Space then adds to it instead of picking). */
  isTyping(): boolean {
    return this.text !== '' && Date.now() - this.at <= OPOR_TYPEAHEAD_MS;
  }

  reset(): void {
    this.text = '';
    this.at = 0;
  }
}
