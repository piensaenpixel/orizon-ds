import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import { oporScrollStop } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_TABLE_MESSAGES } from './messages';

/**
 * Headless scroll box of a table that can be wider than its container. No template, no styles.
 *
 * - While it scrolls it takes a Tab stop (`tabindex="0"`, `role="region"`) named like the table: `labelledBy` (the id
 *   of a visible title), else `label` (the caption), else "Table" from OporI18n. It does so even with controls inside
 *   (`oporScrollStop` with `always`): the keyboard can scroll it without reaching a control.
 * - Tabbing to a control in a column out of view scrolls sideways until all of it, focus ring included, is visible.
 * - `emptyText()` is the library's text for an empty table ("Nothing to show"), with `langAttribute()`.
 *
 * ```html
 * <div oporTableScrollPrimitive label="Top SQL"><table>…</table></div>
 * ```
 */
@Directive({
  selector: '[oporTableScrollPrimitive]',
  exportAs: 'oporTableScrollPrimitive',
  host: {
    '[attr.tabindex]': 'isScrollStop() ? 0 : null',
    '[attr.role]': 'isScrollStop() ? "region" : null',
    '[attr.aria-labelledby]': 'isScrollStop() && labelledBy() ? labelledBy() : null',
    '[attr.aria-label]': 'isScrollStop() && !labelledBy() ? name() : null',
    '[attr.lang]': 'isScrollStop() && !labelledBy() && !label() ? langAttribute() : null',
    '(focusin)': 'reveal($event)',
  },
})
export class OporTableScrollPrimitive {
  /** The table's name (its caption). */
  readonly label = input<string | null | undefined>(undefined);
  /** The id of a visible title that names the table. */
  readonly labelledBy = input<string | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly messages = computed(() => this.i18n.messages()[OPOR_TABLE_MESSAGES]);

  /** It scrolls, so it takes a Tab stop. */
  readonly isScrollStop = oporScrollStop(() => this.host, { always: true });
  /** The name of the scroll box when no title names it. */
  protected readonly name = computed(() => this.label()?.trim() || this.messages().label);
  /** What an empty table says by default. */
  readonly emptyText = computed(() => this.messages().empty);
  /** `lang` for the library's text, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** Tabbing to a control in a column out of view: scroll sideways until all of it, focus ring included, is visible. */
  protected reveal(event: FocusEvent): void {
    const el = this.host;
    const target = event.target as HTMLElement;
    if (target === el || el.scrollWidth <= el.clientWidth) return;
    const box = el.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const pad = 8;
    if (r.left - pad < box.left) el.scrollLeft -= box.left - r.left + pad;
    else if (r.right + pad > box.right) el.scrollLeft += Math.min(r.right + pad - box.right, r.left - pad - box.left);
  }
}
