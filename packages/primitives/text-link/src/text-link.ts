import { Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_TEXT_LINK_MESSAGES } from './messages';

/**
 * Headless text link, on a native `<button>` or `<a href>`: an action that reads as text. No template, no styles.
 *
 * - On a `<button>` it sets `type="button"`, so it never submits a form.
 * - `isExternal` (only on an `<a>`): opens in a new tab (`target="_blank"`, `rel="noreferrer"`), and `newTabText()` is
 *   the hidden text that says so ("(opens in a new tab)", from OporI18n). Render it in a visually hidden element
 *   inside the link, with `[attr.lang]="langAttribute()"`.
 * - `hasStopPropagation`: the click does not reach a clickable row or card around it (the link's own `(click)` still
 *   runs).
 */
@Directive({
  selector: 'button[oporTextLinkPrimitive], a[oporTextLinkPrimitive]',
  exportAs: 'oporTextLinkPrimitive',
  host: {
    '[attr.type]': 'isButton ? "button" : null',
    '[attr.target]': 'opensNewTab() ? "_blank" : null',
    '[attr.rel]': 'opensNewTab() ? "noreferrer" : null',
    '[attr.data-external]': 'opensNewTab() ? "" : null',
    '(click)': 'onClick($event)',
  },
})
export class OporTextLinkPrimitive {
  /** Opens in a new tab and tells screen readers so. Only on an `<a>`. */
  readonly isExternal = input(false, { transform: booleanAttribute });
  /** Stops the click from reaching a clickable row or card around the link. */
  readonly hasStopPropagation = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** It is a `<button>` (else an `<a>`). */
  readonly isButton = this.host.localName === 'button';
  /** It opens a new tab: an external `<a>`. */
  readonly opensNewTab = computed(() => !this.isButton && this.isExternal());
  /** The hidden text for a link that opens a new tab, in the language of OporI18n. */
  readonly newTabText = computed(() => this.i18n.messages()[OPOR_TEXT_LINK_MESSAGES].newTab);
  /** `lang` for that text, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  protected onClick(event: Event): void {
    if (this.hasStopPropagation()) event.stopPropagation();
  }
}
