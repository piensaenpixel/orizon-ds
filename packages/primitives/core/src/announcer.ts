import { DOCUMENT, Injectable, inject, type OnDestroy } from '@angular/core';
import { oporOwnInModal } from './modal-owns';

/**
 * One polite live region for the whole library: what a control says without moving focus ("Working…", "Done").
 * Its own element, so it can carry `lang` when the library speaks another language than the page. Primitives have no
 * styles, so it is hidden with inline styles (the usual visually-hidden rules).
 */
@Injectable({ providedIn: 'root' })
export class OporAnnouncer implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private region: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private release: () => void = () => undefined;

  /**
   * Says `message` politely. `lang` when it differs from the document's. `from` is the control that speaks: inside an
   * open `aria-modal` dialog the region is added to the dialog's `aria-owns` (until the next announcement), because a
   * screen reader ignores what is outside the dialog.
   */
  announce(message: string, lang?: string | null, from?: Element): void {
    const region = this.ensureRegion();
    if (!region) return;
    clearTimeout(this.timer);
    this.release();
    this.release = from ? oporOwnInModal(from, region.id) : () => undefined;
    if (lang) region.setAttribute('lang', lang);
    else region.removeAttribute('lang');
    // Empty first, then write after a tick: screen readers announce a change, not a text that stays the same
    region.textContent = '';
    this.timer = setTimeout(() => (region.textContent = message), 100);
  }

  /** The current text of the region (tests). */
  get text(): string {
    return this.region?.textContent ?? '';
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.release();
    this.region?.remove();
    this.region = null;
  }

  private ensureRegion(): HTMLElement | null {
    if (this.region?.isConnected) return this.region;
    const body = this.doc?.body;
    if (!body) return null;
    const el = this.doc.createElement('div');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.setAttribute('data-opor-own', '');
    el.id = 'opor-announcer';
    el.className = 'opor-visually-hidden';
    Object.assign(el.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: '-1px',
      padding: '0',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
      border: '0',
    });
    body.appendChild(el);
    this.region = el;
    return el;
  }
}
