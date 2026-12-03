import { DOCUMENT, Directive, ElementRef, afterNextRender, booleanAttribute, computed, contentChildren, effect, inject, input, linkedSignal, output, untracked } from '@angular/core';
import { oporDevWarn, oporHasCount, oporId, oporOptionalBoolean } from '@opor/primitives/core';
import { OPOR_NAV_GROUP, OporNavItemPrimitive } from '@opor/primitives/nav-item';

/**
 * Headless nav group: a block of nav items under a small heading ("Management"), read as a group named by it.
 * `@opor/ui/nav-group` draws it.
 *
 * - It provides `OPOR_NAV_GROUP`, so the NavItems inside collapse with it. `isCollapsed` unset follows the group or
 *   side menu around it (a collapsed Sidebar collapses every group).
 * - `label` names the group (bind `labelId` on the heading). Without it, it only groups.
 * - `count` (and `countLabel`, how it is read) goes with the heading ("Management 3").
 * - `isCollapsible`: the heading is a button that folds the group: bind `current()` as its aria-expanded and
 *   `contentId` as its aria-controls, and call `toggle()`. `[(isOpen)]` says whether it is open. Collapsed (icons only)
 *   there is nothing to fold: `isFoldable()` turns false and the rows show. A group that holds the current item
 *   (`isCurrent`) opens when that item becomes current, so the page you are on is never hidden; the person can still
 *   fold it. Folded from code with focus inside, focus moves to the heading button (`aria-controls` = `contentId`).
 */
@Directive({
  selector: '[oporNavGroupPrimitive]',
  exportAs: 'oporNavGroupPrimitive',
  providers: [{ provide: OPOR_NAV_GROUP, useFactory: () => ({ isCollapsed: inject(OporNavGroupPrimitive).collapsed }) }],
  host: {
    role: 'group',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
    '[attr.data-collapsed]': 'collapsed() ? "" : null',
    '[attr.data-foldable]': 'isFoldable() ? "" : null',
    '[attr.data-open]': 'isExpanded() ? "" : null',
  },
})
export class OporNavGroupPrimitive {
  /** The heading ("Management"), which names the group. */
  readonly label = input<string | null | undefined>(undefined);
  /** A number beside the heading; 0, empty or unset shows nothing. */
  readonly count = input<number | string | null | undefined>(undefined);
  /** How the count is read ("3 open actions"); else the number. */
  readonly countLabel = input<string | null | undefined>(undefined);
  /** The heading folds the group. */
  readonly isCollapsible = input(false, { transform: booleanAttribute });
  /** Open (the default) or folded, for a collapsible group. Two-way: `[(isOpen)]`. */
  readonly isOpen = input(true, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  /** Only icons. Unset: follows the group or side menu around it. */
  readonly isCollapsed = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });

  private readonly parent = inject(OPOR_NAV_GROUP, { optional: true, skipSelf: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly items = contentChildren(OporNavItemPrimitive, { descendants: true });
  /** One of its items is the page you are on. */
  readonly hasCurrent = computed(() => this.items().some((item) => item.isCurrent()));

  readonly labelId = oporId('opor-nav-group-label');
  readonly contentId = oporId('opor-nav-group-content');
  /** Open or folded (follows `isOpen`, and `toggle()`). */
  readonly current = linkedSignal(() => this.isOpen());
  /** Only icons: its own setting, else the parent's. */
  readonly collapsed = computed(() => this.isCollapsed() ?? this.parent?.isCollapsed() ?? false);
  /** The heading is a button that folds the rows (collapsible, and not collapsed). */
  readonly isFoldable = computed(() => this.isCollapsible() && !this.collapsed() && !!this.label());
  /** The rows show. */
  readonly isExpanded = computed(() => !this.isFoldable() || this.current());
  readonly hasCount = computed(() => oporHasCount(this.count()));
  /** How the count is read after the heading. */
  readonly countText = computed(() => (this.hasCount() ? this.countLabel() || String(this.count()) : ''));

  constructor() {
    // The current item moves into this group (or starts in it): open, so the page you are on shows
    effect(() => {
      if (this.hasCurrent()) untracked(() => this.current.set(true));
    });
    // Folded with focus inside (from code: the person folds with the heading, which keeps focus): focus the heading
    effect(() => {
      if (this.isExpanded()) return;
      untracked(() => {
        const rows = this.doc.getElementById(this.contentId);
        if (!rows?.contains(this.doc.activeElement)) return;
        this.host.querySelector<HTMLElement>(`[aria-controls="${this.contentId}"]`)?.focus();
      });
    });
    afterNextRender(() => {
      if (this.isCollapsible() && !this.label()) oporDevWarn('A collapsible nav group needs a label: it is the button that folds it.', this.host);
    });
  }

  /** Folds or unfolds the rows. */
  toggle(): void {
    if (!this.isFoldable()) return;
    this.current.set(!this.current());
    this.isOpenChange.emit(this.current());
  }
}
