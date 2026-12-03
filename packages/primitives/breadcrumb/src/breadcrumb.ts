import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input } from '@angular/core';
import { oporDevWarn, oporLandmark } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_BREADCRUMB_MESSAGES } from './messages';

/**
 * Headless breadcrumb: a navigation landmark named "Breadcrumb" (from OporI18n, or `label`). Put an ordered list of
 * `[oporBreadcrumbItemPrimitive]` inside it. `@opor/ui/breadcrumb` renders the list for you.
 *
 * On a `<nav>` it keeps the native role; on any other element it gets role="navigation" (`oporLandmark`). In
 * development it warns when no item, or more than one, is the current page.
 *
 * ```html
 * <nav oporBreadcrumbPrimitive><ol><li oporBreadcrumbItemPrimitive><a href="/databases">Databases</a></li>
 *   <li oporBreadcrumbItemPrimitive isCurrent #c="oporBreadcrumbItemPrimitive">
 *     <span [attr.aria-current]="c.ariaCurrent()">PROD_ACME_01</span></li></ol></nav>
 * ```
 */
@Directive({
  selector: '[oporBreadcrumbPrimitive]',
  exportAs: 'oporBreadcrumbPrimitive',
  host: {
    '[attr.role]': 'landmark.role',
    '[attr.aria-label]': 'landmark.label()',
  },
})
export class OporBreadcrumbPrimitive {
  /** The name of the landmark. Default: "Breadcrumb", in the language of OporI18n. */
  readonly label = input<string | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly landmark = oporLandmark(this.label, () => this.i18n.messages()[OPOR_BREADCRUMB_MESSAGES].label);

  constructor() {
    afterNextRender(() => {
      const current = this.host.querySelectorAll('[data-current]').length;
      if (current === 0) oporDevWarn('A breadcrumb ends with the current page: mark its last item isCurrent.', this.host);
      if (current > 1) oporDevWarn('A breadcrumb has one current page: only one item is isCurrent.', this.host);
    });
  }
}

/**
 * One step of a breadcrumb. `isCurrent` marks the page you are on; the others hold a link (or a button) to go back to
 * that level, or plain text for a level that is not a page of its own. `aria-current="page"` goes on what names the
 * step (its link or its text: bind `ariaCurrent()` there), not on the list item, so screen readers say it with the
 * name. The item itself carries `data-current` for styles.
 */
@Directive({
  selector: '[oporBreadcrumbItemPrimitive]',
  exportAs: 'oporBreadcrumbItemPrimitive',
  host: {
    '[attr.data-current]': 'isCurrent() ? "" : null',
  },
})
export class OporBreadcrumbItemPrimitive {
  readonly isCurrent = input(false, { transform: booleanAttribute });
  /** `"page"` on the current step, for its link or text. */
  readonly ariaCurrent = computed(() => (this.isCurrent() ? ('page' as const) : null));
}
