import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporNavGroupPrimitive } from '@opor/primitives/nav-group';

/**
 * NavGroup: a block of NavItems under a small heading ("Management"), read as a group named by it. Without `label`
 * it only groups (the first block of a menu).
 *
 * - `count` (read as `countLabel`, else the number) sits at the end of the heading.
 * - `isCollapsible`: the heading is a button that folds the rows (aria-expanded, aria-controls); `[(isOpen)]` says
 *   whether it is open. The fold animates the height and the chevron turns; reduced motion folds at once. Folded rows
 *   are inert, out of the tab order and hidden from screen readers.
 * - Collapsed (`isCollapsed`, or a collapsed Sidebar around it): the heading hides behind a short line (still read as
 *   the group's name), its NavItems show only their icons, and nothing folds.
 * - It provides `OPOR_NAV_GROUP`, which NavItem reads.
 *
 * ```html
 * <opor-nav-group label="Management" isCollapsible [count]="2" countLabel="2 open actions">
 *   <a opor-nav-item href="/actions" label="Actions" [count]="2"><svg slot="icon-start" lucideListChecks></svg></a>
 * </opor-nav-group>
 * ```
 */
@Component({
  selector: 'opor-nav-group',
  exportAs: 'oporNavGroup',
  hostDirectives: [
    {
      directive: OporNavGroupPrimitive,
      inputs: ['label', 'count', 'countLabel', 'isCollapsible', 'isOpen', 'isCollapsed'],
      outputs: ['isOpenChange'],
    },
  ],
  template: `
    @if (group.label()) {
      @if (group.isFoldable()) {
        <button type="button" class="header toggle" data-opor-own [attr.aria-expanded]="group.current()" [attr.aria-controls]="group.contentId" (click)="group.toggle()">
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
          </svg>
          <span class="label" [id]="group.labelId">{{ group.label() }}</span>
          @if (group.hasCount()) {
            <span class="count" aria-hidden="true">{{ group.count() }}</span>
            <span class="opor-visually-hidden">, {{ group.countText() }}</span>
          }
        </button>
      } @else {
        <div class="header" data-opor-own>
          <span class="label" [id]="group.labelId">{{ group.label() }}</span>
          @if (group.hasCount() && !group.collapsed()) {
            <span class="count" aria-hidden="true">{{ group.count() }}</span>
            <span class="opor-visually-hidden">, {{ group.countText() }}</span>
          }
        </div>
        @if (group.collapsed()) {
          <span class="separator" data-opor-own aria-hidden="true"></span>
        }
      }
    }
    <div class="rows" [id]="group.contentId" [attr.inert]="group.isExpanded() ? null : ''">
      <div class="rows-in"><ng-content /></div>
    </div>
  `,
  styleUrl: './nav-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-nav-group' },
})
export class OporNavGroup {
  protected readonly group = inject(OporNavGroupPrimitive);
}
