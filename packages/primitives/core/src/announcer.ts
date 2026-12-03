import { DOCUMENT, Injectable, inject, type OnDestroy } from '@angular/core';
import { oporOwnInModal } from './modal-owns';

/** The pause between emptying the region and writing a message: screen readers announce a change. */
export const OPOR_ANNOUNCE_DELAY_MS = 100;
/** How long a message stays in the region before the next one in the queue replaces it. */
export const OPOR_ANNOUNCE_HOLD_MS = 400;

interface OporAnnouncement {
  readonly message: string;
  readonly lang: string | null | undefined;
  readonly from: Element | undefined;
}

/**
 * One polite live region for the whole library: what a control says without moving focus ("Working…", "Done").
 * Its own element, so it can carry `lang` when the library speaks another language than the page. Primitives have no
 * styles, so it is hidden with inline styles (the usual visually-hidden rules).
 *
 * Messages are queued, never replaced: each one is written after `OPOR_ANNOUNCE_DELAY_MS` and stays at least
 * `OPOR_ANNOUNCE_HOLD_MS` before the next. A message equal to one not written yet is dropped (two controls saying
 * the same at once); one equal to a message already written is said again (a second failed submit, same error).
 */
@Injectable({ providedIn: 'root' })
export class OporAnnouncer implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private region: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private release: () => void = () => undefined;
  private readonly queue: OporAnnouncement[] = [];
  private busy = false;
  /** The message about to be written (the region is empty until then). */
  private writing: OporAnnouncement | null = null;

  /**
   * Says `message` politely, after any message still waiting. `lang` when it differs from the document's. `from` is
   * the control that speaks: inside an open `aria-modal` dialog the region is added to the dialog's `aria-owns`
   * (until the next announcement), because a screen reader ignores what is outside the dialog.
   */
  announce(message: string, lang?: string | null, from?: Element): void {
    const same = (a: OporAnnouncement | null) => a?.message === message && a.lang === lang;
    if (!message || same(this.writing) || this.queue.some(same)) return;
    this.queue.push({ message, lang, from });
    if (!this.busy) this.next();
  }

  private next(): void {
    const item = this.queue.shift();
    const region = item && this.ensureRegion();
    if (!item || !region) {
      this.busy = false;
      this.queue.length = 0;
      return;
    }
    this.busy = true;
    this.writing = item;
    this.release();
    this.release = item.from ? oporOwnInModal(item.from, region.id) : () => undefined;
    if (item.lang) region.setAttribute('lang', item.lang);
    else region.removeAttribute('lang');
    // Empty first, then write after a tick: screen readers announce a change, not a text that stays the same
    region.textContent = '';
    this.timer = setTimeout(() => {
      region.textContent = item.message;
      this.writing = null;
      // Let it be read before the next one replaces it
      this.timer = setTimeout(() => this.next(), OPOR_ANNOUNCE_HOLD_MS);
    }, OPOR_ANNOUNCE_DELAY_MS);
  }

  /** The current text of the region (tests). */
  get text(): string {
    return this.region?.textContent ?? '';
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.queue.length = 0;
    this.writing = null;
    this.busy = false;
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
