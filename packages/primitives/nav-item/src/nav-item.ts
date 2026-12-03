import { Directive, InjectionToken, type Signal, booleanAttribute, computed, inject, input } from '@angular/core';
import { oporHasCount, oporOptionalBoolean, oporOptionalNumber } from '@opor/primitives/core';

/** What a group of nav items shares with them: provided by a NavGroup, so collapsing the group collapses its items. */
export interface OporNavGroupContext {
  readonly isCollapsed: Signal<boolean>;
}

/**
 * Provided by a nav group around the items (NavGroup, and Sidebar for every group inside it). Optional: an item
 * without one is expanded unless it says otherwise (`isCollapsed`).
 */
export const OPOR_NAV_GROUP = new InjectionToken<OporNavGroupContext>('OporNavGroup');

/**
 * Headless nav item: one destination in a side navigation, or one row of a folder tree, on a native `<button>` or `<a>`.
 * Use it with `OporButtonPrimitive` on the same element (type and disabled); `@opor/ui/nav-item` composes both.
 *
 * - `isCurrent`: the page you are on, `aria-current="page"`.
 * - `isExpanded` (true or false, unset by default) makes it a folder of a tree: `aria-expanded`. `level` is its depth.
 * - `isCollapsed` (or a collapsed group, `OPOR_NAV_GROUP`): only the icon shows, so the item is named by `aria-label`:
 *   the label plus the count (`countLabel`, else the number): "Detections, 3 new".
 *
 * ```html
 * <a oporButtonPrimitive oporNavItemPrimitive href="/home" label="Home" isCurrent>…</a>
 * ```
 */
@Directive({
  selector: '[oporNavItemPrimitive]',
  exportAs: 'oporNavItemPrimitive',
  host: {
    '[attr.aria-current]': 'isCurrent() ? "page" : null',
    '[attr.aria-expanded]': 'isExpanded() ?? null',
    '[attr.aria-label]': 'collapsed() ? collapsedName() : null',
    '[attr.data-current]': 'isCurrent() ? "" : null',
    '[attr.data-collapsed]': 'collapsed() ? "" : null',
  },
})
export class OporNavItemPrimitive {
  /** Names the item, also when collapsed. */
  readonly label = input.required<string>();
  /** A number on the end side ("3"); 0, empty or unset shows nothing. */
  readonly count = input<number | string | null | undefined>(undefined);
  /** How the count is read ("3 new"); else the number. */
  readonly countLabel = input<string | null | undefined>(undefined);
  readonly isCurrent = input(false, { transform: booleanAttribute });
  /** Unset: not a folder. True or false: a folder of a tree, open or closed. */
  readonly isExpanded = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  /** The depth in a tree (0 or unset: top level). */
  readonly level = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  /** Only the icon. Unset: follows the group around it. */
  readonly isCollapsed = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });

  private readonly group = inject(OPOR_NAV_GROUP, { optional: true });

  /** Only the icon shows: its own setting, else the group's. */
  readonly collapsed = computed(() => this.isCollapsed() ?? this.group?.isCollapsed() ?? false);
  readonly hasCount = computed(() => oporHasCount(this.count()));
  /** The name while collapsed: the label and the count. */
  readonly collapsedName = computed(() => [this.label(), this.hasCount() ? (this.countLabel() || String(this.count())) : null].filter(Boolean).join(', '));
}
