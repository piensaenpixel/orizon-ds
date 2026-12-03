import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OporNavItemPrimitive } from '@opor/primitives/nav-item';
import { OPOR_TOOLTIP_DELAY_MS, oporTooltip } from '@opor/ui/tooltip';

/**
 * NavItem: one destination in the side navigation, or one row of a library tree, on a native `<button>` or `<a>`.
 *
 * - `label` (required) names the item, also when collapsed. The icon goes in `[slot=icon-start]`. Content (a Badge: "New")
 *   goes after the label.
 * - `count` is a number on the end side, read as ", 3" or as `countLabel` (", 3 new"). `shortcut` shows a key
 *   (decorative: add aria-keyshortcuts if the app binds it).
 * - `isCurrent` marks the page you are on: aria-current="page", a filled background and medium weight. Never a bar on
 *   the start side.
 * - `isCollapsed` (or a collapsed group, `OPOR_NAV_GROUP`; no NavGroup provides it yet, it comes in batch 2): only the
 *   icon, 32px square; the label shows in a Tooltip
 *   and still names the item, the count becomes a small number on the corner. A long label cut with an ellipsis shows
 *   whole in a Tooltip on hover or focus.
 * - Tree: `isExpanded` (true or false) makes it a folder, with a chevron and aria-expanded; `level` indents it.
 * - `disabled`: native on a `<button>`; on an `<a>`, aria-disabled and out of the tab order. For a "Coming soon"
 *   item add `isDisabledInteractive` (it stays focusable and ignores activation) and say why in `description`, which
 *   shows in its Tooltip and is read as a description: `<button opor-nav-item label="Capacity" disabled
 *   isDisabledInteractive description="Coming soon">`.
 *
 * ```html
 * <a opor-nav-item href="/detections" label="Detections" [count]="3" countLabel="3 new"><svg slot="icon-start" lucideRadar></svg></a>
 * ```
 */
@Component({
  selector: 'button[opor-nav-item], a[opor-nav-item]',
  exportAs: 'oporNavItem',
  hostDirectives: [
    { directive: OporButtonPrimitive, inputs: ['disabled', 'isDisabledInteractive'] },
    { directive: OporNavItemPrimitive, inputs: ['label', 'count', 'countLabel', 'isCurrent', 'isExpanded', 'level', 'isCollapsed'] },
  ],
  template: `
    @if (item.isExpanded() !== undefined) {
      <svg class="chevron" data-opor-own viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
    }
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    @if (!item.collapsed()) {
      <span #text class="text">{{ item.label() }}</span>
    }
    <span class="extra"><ng-content /></span>
    @if (item.hasCount()) {
      <span class="count" data-opor-own aria-hidden="true">{{ item.count() }}</span>
      @if (!item.collapsed()) {
        <span class="opor-visually-hidden" data-opor-own>, {{ item.countLabel() || item.count() }}</span>
      }
    }
    @if (!item.collapsed() && shortcut()) {
      <kbd class="kbd" data-opor-own aria-hidden="true">{{ shortcut() }}</kbd>
    }
  `,
  styleUrl: './nav-item.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-nav-item',
    '[attr.data-tree]': 'item.isExpanded() !== undefined ? "" : null',
    '[attr.data-open]': 'item.isExpanded() ? "" : null',
    '[attr.data-level]': 'item.level() || null',
    '[style.--_level]': 'item.level() || null',
    '(pointerenter)': 'measure()',
  },
})
export class OporNavItem {
  /** A key shown on the end side ("D"). Decorative: add aria-keyshortcuts if the app binds it. */
  readonly shortcut = input<string | null | undefined>(undefined);
  /** Says more than the label ("Coming soon"): shows in the Tooltip and is read as a description. */
  readonly description = input<string | null | undefined>(undefined);

  protected readonly item = inject(OporNavItemPrimitive);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly text = viewChild<ElementRef<HTMLElement>>('text');
  /** The label is cut with an ellipsis. */
  private readonly cut = signal(false);

  constructor() {
    oporTooltip(this.host, {
      content: () => {
        const hidden = this.item.collapsed() || this.cut();
        const more = this.description()?.trim();
        if (more) return hidden ? `${this.item.label()} · ${more}` : more;
        return hidden ? this.item.label() : null;
      },
      variant: () => (this.description()?.trim() ? 'description' : 'label'),
      side: () => 'end',
      delay: () => OPOR_TOOLTIP_DELAY_MS,
    });
    // A long name cut with an ellipsis: measured when its box changes size and again on hover
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.measure()) : null;
    effect(() => {
      const t = this.text()?.nativeElement;
      ro?.disconnect();
      if (t) {
        ro?.observe(t);
        untracked(() => this.measure());
      } else {
        untracked(() => this.cut.set(false));
      }
    });
    inject(DestroyRef).onDestroy(() => ro?.disconnect());
  }

  protected measure(): void {
    const t = this.text()?.nativeElement;
    this.cut.set(!!t && t.scrollWidth > t.clientWidth + 1);
  }
}
