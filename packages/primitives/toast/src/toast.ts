import { DOCUMENT, DestroyRef, Directive, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import {
  OPOR_EXIT_MS,
  OPOR_FOCUS_ACTION_SHORTCUT,
  OporToastStack,
  oporDevWarn,
  oporFocus,
  oporId,
  oporOwnInModal,
  oporReducedMotion,
  oporShortcut,
  type OporToast,
  type OporToastOptions,
} from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * Shows a toast: `inject(OporToastService).show('Link copied')`, or with a tone, a duration and one action:
 * `show('Workflow deleted', { action: { label: 'Undo', run: () => restore() } })`. Mount `<opor-toaster />` once at the
 * root of the app to render them.
 *
 * It is the app's door to `OporToastStack` (core), the one queue the library uses too (a copy that fails shows its red
 * toast there): one toast at a time, plain toasts time out (`OPOR_TOAST_MS`) and wait while hovered or focused, and a
 * toast with an action, or a red one, never times out (WCAG 2.2.1).
 */
@Injectable({ providedIn: 'root' })
export class OporToastService {
  private readonly stack = inject(OporToastStack);
  /** The toast shown, or null. */
  readonly current = this.stack.current;

  show(message: string, options: OporToastOptions = {}): void {
    if (!this.stack.owner()) oporDevWarn('A toast was shown with no <opor-toaster> mounted: mount one at the root of the app.');
    this.stack.show(message, options);
  }

  /** Closes the toast shown (the next one that was waiting, if any, shows). */
  dismiss(): void {
    this.stack.dismiss();
  }
}

/** What the Toaster's live regions say: the message, and whether the action hint follows it. */
export interface OporToastSaid {
  message: string;
  /** The toast has an action: the hint ("Press Alt+Shift+T to reach it.") is read after the message. */
  hasHint: boolean;
  /** A red toast: said in the alert region (role="alert"), not the polite one. */
  isAlert: boolean;
}

/** How long the live regions stay empty before the next message is written, so the same text twice is still read (ms). */
const SAY_DELAY_MS = 100;

/**
 * Headless Toaster: where the toasts of `OporToastStack` render. `@opor/ui/toast` (`<opor-toaster>`) draws them.
 *
 * - Several may be mounted: only the first one (`isActive`) renders; when it goes, the next takes over.
 * - `shown()` is the toast on screen plus the ones still playing their exit (`isLeaving`: render them with
 *   `data-opor-leaving` and `inert`). A new toast can arrive while the last one leaves, so two can be on screen at
 *   once: that is why it keeps its own list and timers instead of `oporPresence`, which handles one layer.
 * - What is read goes through two live regions the UI keeps in the region at all times, visually hidden: a polite one
 *   (`role="status"`) and, for a red toast, an alert one (`role="alert"`). `said()` is what they hold: empty first,
 *   then the message after a short delay, so a repeated message is read again. The toast's buttons sit outside them,
 *   so their names are not read as part of the message.
 * - The region the UI passes to `attach` moves to the end of `<body>`, marked `aria-live="off"` (its live regions
 *   inside keep their own politeness), and is removed when the Toaster goes. A direct child of body with `aria-live`
 *   is the one sibling a modal dialog does not make inert (`oporInertBackground`). While an `aria-modal` dialog is
 *   open the region's id is also added to the dialog's `aria-owns` (`oporOwnInModal`), so a screen reader that ignores
 *   everything outside the dialog still reaches it; `isInModal` says so. A native `<dialog>` opened with `showModal()`
 *   puts the page, toasts included, behind its top layer: give that dialog `aria-modal="true"` and keep toasts for
 *   after it closes.
 * - Pointer over a toast, or focus inside: its timer waits (`pause`/`resume` on the stack).
 * - Escape, with focus inside a toast that does not time out, closes it. Closing it from within puts focus back where
 *   it came from.
 * - Alt+Shift+T (`OPOR_FOCUS_ACTION_SHORTCUT`) moves focus to the toast's first button (its action, else Dismiss).
 *   Not while a modal dialog is open: the dialog keeps focus inside it, so the shortcut does nothing and the hint is
 *   not read. Its toasts are still read, and the person reaches the action after the dialog closes.
 */
@Directive({
  selector: '[oporToasterPrimitive]',
  exportAs: 'oporToasterPrimitive',
})
export class OporToasterPrimitive {
  readonly stack = inject(OporToastStack);
  private readonly i18n = inject(OporI18n);
  private readonly doc = inject(DOCUMENT);

  /** This Toaster renders (the first one mounted). */
  readonly isActive = computed(() => this.stack.owner() === this);
  /** The toast shown and the ones still playing their exit. */
  readonly shown = signal<readonly OporToast[]>([]);
  /** An open `aria-modal` dialog owns the region (`aria-owns`). */
  readonly isInModal = signal(false);
  /** The id of the region: bind it as `[id]` on the element passed to `attach`. */
  readonly regionId = oporId('opor-toaster');
  /** What the live regions hold, or null between messages. */
  readonly said = signal<OporToastSaid | null>(null);
  private readonly messages = computed(() => this.i18n.messages()[this.stack.messagesGroup]);
  /** The hint read after a toast with an action ("Press Alt+Shift+T to reach it."). */
  readonly actionHint = computed(() => this.messages().actionHint);
  /** The name of the Dismiss button ("Dismiss", in the language of OporI18n). */
  readonly dismissName = computed(() => this.messages().dismiss);
  /** `lang` for the library's strings (the hint, Dismiss), only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;
  /** `lang` for the Dismiss button's name. */
  readonly dismissLang = this.i18n.langAttribute;

  private region: HTMLElement | null = null;
  private back: HTMLElement | null = null;
  private observer: MutationObserver | null = null;
  private release: () => void = () => undefined;

  constructor() {
    this.stack.register(this);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let sayTimer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const t = this.stack.current();
      untracked(() => {
        const before = this.shown();
        if (before[before.length - 1]?.id !== t?.id) {
          clearTimeout(sayTimer);
          this.said.set(null);
          if (t) {
            const said = { message: t.message, hasHint: !!t.action && !this.isInModal(), isAlert: t.tone === 'red' };
            sayTimer = setTimeout(() => this.said.set(said), SAY_DELAY_MS);
          }
        }
        const leaving = oporReducedMotion() ? [] : before.filter((s) => s.id !== t?.id);
        // Focus inside a toast that is replaced would fall to the page: put it back where it came from
        const focusLeft = before.some((s) => s.id !== t?.id && this.focusIsIn(s));
        this.shown.set(t ? [...leaving, t] : leaving);
        if (focusLeft) this.restoreFocus();
        if (!leaving.length) return;
        const timer = setTimeout(() => {
          timers.delete(timer);
          this.shown.update((list) => list.filter((s) => s.id === this.stack.current()?.id || !leaving.includes(s)));
        }, OPOR_EXIT_MS);
        timers.add(timer);
      });
    });
    effect(() => {
      if (this.isActive()) untracked(() => this.place());
    });
    oporShortcut(OPOR_FOCUS_ACTION_SHORTCUT, () => {
      // A modal dialog keeps focus inside it: the toast is outside
      if (!this.isActive() || this.isInModal()) return false;
      const button = this.region?.querySelector<HTMLElement>('[data-opor-toast]:not([data-opor-leaving]) button');
      if (!button) return false;
      if (!button.closest('[data-opor-toast]')?.contains(this.doc.activeElement)) this.back = this.doc.activeElement as HTMLElement | null;
      oporFocus(button);
      return true;
    });
    inject(DestroyRef).onDestroy(() => {
      this.stack.unregister(this);
      timers.forEach(clearTimeout);
      clearTimeout(sayTimer);
      this.observer?.disconnect();
      this.release();
      this.region?.remove();
    });
  }

  /** The toast is playing its exit. */
  isLeaving(t: OporToast): boolean {
    return t.id !== this.stack.current()?.id;
  }

  /** The region the UI renders (always there, with the live regions inside, so they exist before the first message). */
  attach(region: HTMLElement): void {
    this.region = region;
    // A direct child of body with aria-live: a modal dialog leaves it out of the inert background
    region.setAttribute('aria-live', 'off');
    if (this.doc.body && region.parentElement !== this.doc.body) this.doc.body.appendChild(region);
    this.observer?.disconnect();
    if (typeof MutationObserver !== 'undefined' && this.doc.body) {
      // A dialog opening or closing anywhere: an aria-modal element added or removed, or its attribute changed
      this.observer = new MutationObserver((records) => {
        if (records.some((r) => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some((n) => n instanceof Element && !region.contains(n)))) {
          this.place();
        }
      });
      this.observer.observe(this.doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal'] });
    }
    this.place();
  }

  pointerEnter(): void {
    this.stack.pause('hover');
  }
  pointerLeave(): void {
    this.stack.resume('hover');
  }

  focusIn(event: FocusEvent): void {
    const box = event.currentTarget as HTMLElement;
    const from = event.relatedTarget as HTMLElement | null;
    if (!box.contains(from) && from) this.back = from;
    this.stack.pause('focus');
  }
  focusOut(event: FocusEvent): void {
    const box = event.currentTarget as HTMLElement;
    if (!box.contains(event.relatedTarget as Node | null)) this.stack.resume('focus');
  }

  keydown(event: KeyboardEvent, t: OporToast): void {
    if (event.key !== 'Escape' || !t.isPersistent) return;
    event.preventDefault();
    event.stopPropagation();
    this.dismiss();
  }

  /** Runs the toast's action and closes it. */
  act(): void {
    this.restoreFocus();
    this.stack.act();
  }

  /** Closes the toast (Dismiss, Escape). */
  dismiss(): void {
    this.restoreFocus();
    this.stack.dismiss();
  }

  private focusIsIn(t: OporToast): boolean {
    const active = this.doc.activeElement;
    return !!active && !!this.region?.querySelector(`[data-opor-toast="${t.id}"]`)?.contains(active);
  }

  private restoreFocus(): void {
    const active = this.doc.activeElement;
    const to = this.back;
    this.back = null;
    if (!this.region?.contains(active)) return;
    if (to?.isConnected) oporFocus(to);
    else (active as HTMLElement | null)?.blur();
  }

  /** Puts the region in the `aria-owns` of the top open modal dialog, or takes it out. */
  private place(): void {
    if (!this.region || !this.isActive()) return;
    const modal = [...this.doc.querySelectorAll<HTMLElement>('[aria-modal="true"]')].filter((el) => !el.contains(this.region)).pop() ?? null;
    this.release();
    this.release = modal ? oporOwnInModal(modal, this.regionId) : () => undefined;
    this.isInModal.set(!!modal);
  }
}
