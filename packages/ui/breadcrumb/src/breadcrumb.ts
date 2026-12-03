import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, inject, input } from '@angular/core';
import { OporBreadcrumbItemPrimitive, OporBreadcrumbPrimitive } from '@opor/primitives/breadcrumb';

/**
 * Breadcrumb: where you are. A navigation landmark named "Breadcrumb" (in the language of OporI18n, or `label`) with a
 * list of `opor-breadcrumb-item`; the last one is the current page (`isCurrent`). The slashes between items are
 * decorative.
 *
 * Each item holds what the app needs: a link (`<a href>` or `<a routerLink>`), a `<button>` for an action, or plain text
 * for a level that is not a page. Links and buttons are styled by the item.
 *
 * ```html
 * <opor-breadcrumb>
 *   <opor-breadcrumb-item><a routerLink="/databases">Databases</a></opor-breadcrumb-item>
 *   <opor-breadcrumb-item><svg slot="icon-start" lucideFolder></svg>Team</opor-breadcrumb-item>
 *   <opor-breadcrumb-item isCurrent isMono>PROD_ACME_01</opor-breadcrumb-item>
 * </opor-breadcrumb>
 * ```
 */
@Component({
  selector: 'opor-breadcrumb',
  exportAs: 'oporBreadcrumb',
  hostDirectives: [{ directive: OporBreadcrumbPrimitive, inputs: ['label'] }],
  template: `<div class="list" role="list"><ng-content /></div>`,
  styleUrl: './breadcrumb.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-breadcrumb' },
})
export class OporBreadcrumb {}

/**
 * One step of a Breadcrumb. `isCurrent` marks the page you are on (aria-current="page" on its content, the text colour
 * and medium weight); its content can be more than a name (an InlineEdit to rename it, the name and a Badge). `isMono` writes it
 * in the monospace font (a database or table name). An icon goes in `[slot=icon-start]`, decorative.
 */
@Component({
  selector: 'opor-breadcrumb-item',
  exportAs: 'oporBreadcrumbItem',
  hostDirectives: [{ directive: OporBreadcrumbItemPrimitive, inputs: ['isCurrent'] }],
  template: `
    <span class="separator" data-opor-own aria-hidden="true">/</span>
    <span class="crumb" [attr.aria-current]="item.ariaCurrent()">
      <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
      <ng-content />
    </span>
  `,
  styleUrl: './breadcrumb-item.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-breadcrumb-item',
    role: 'listitem',
    '[attr.data-mono]': 'isMono() ? "" : null',
  },
})
export class OporBreadcrumbItem {
  /** Monospace (a database or table name). */
  readonly isMono = input(false, { transform: booleanAttribute });

  protected readonly item = inject(OporBreadcrumbItemPrimitive);
}
