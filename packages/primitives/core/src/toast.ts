import { Injectable, type OnDestroy, computed, signal } from '@angular/core';
import { oporDevWarn } from './dev';
import { OPOR_TOAST_MESSAGES } from './messages';
import type { OporTone } from './tone';
import { OporPausableTimer } from './timer';

/**
 * green (done, a check: the default), amber (needs attention), red (broken: stays until dismissed) or neutral
 * (information, not a success). A subset of `OporTone`; the colours are the `color.toast.icon-*` tokens.
 */
export type OporToastTone = Extract<OporTone, 'green' | 'amber' | 'red' | 'neutral'>;
const TOAST_TONES: readonly string[] = ['green', 'amber', 'red', 'neutral'] satisfies OporToastTone[];

/** How long a plain toast stays (ms). */
export const OPOR_TOAST_MS = 5000;
/** The least time a paused toast gets back when the pointer or focus leaves it (ms). */
export const OPOR_TOAST_RESUME_MS = 1200;

export interface OporToastOptions {
  tone?: OporToastTone;
  /** Ms before a plain toast closes (`OPOR_TOAST_MS`). Ignored with an action or when red: those never time out (WCAG 2.2.1). */
  duration?: number;
  /** One action (Undo): pressing it runs `run` and closes the toast. */
  action?: { label: string; run: () => void };
}

/** The toast on screen. */
export interface OporToast {
  id: number;
  message: string;
  tone: OporToastTone;
  action: { label: string; run: () => void } | null;
  /** No timeout (it has an action, or it is red): it shows a Dismiss button. */
  isPersistent: boolean;
}

/**
 * The toast queue, with no look: `inject(OporToastStack).show('Link copied')`. A Toaster renders `current()`.
 *
 * - One toast at a time: a new one replaces the one shown, except that a toast without an action never replaces a live
 *   one with an action (it waits, and shows when that one closes).
 * - Plain toasts time out (`OPOR_TOAST_MS`) and wait while the pointer is over them or focus is inside (`pause` and
 *   `resume`). With an action, or red, it never times out (WCAG 2.2.1).
 * - Several Toasters may be mounted: the first one registered is the `owner` and renders; when it goes, the next takes
 *   over.
 * - `messagesGroup` names the i18n group of its strings (Dismiss, the action hint): `OporI18n.messages()[group]`.
 */
@Injectable({ providedIn: 'root' })
export class OporToastStack implements OnDestroy {
  /** The i18n group of the toast's strings (`dismiss`, `actionHint`). */
  readonly messagesGroup = OPOR_TOAST_MESSAGES;

  private readonly state = signal<OporToast | null>(null);
  /** The toast shown, or null. */
  readonly current = this.state.asReadonly();
  private readonly owners = signal<readonly object[]>([]);
  /** The Toaster that renders: the first one registered. */
  readonly owner = computed(() => this.owners()[0] ?? null);

  private seq = 0;
  private readonly held = { hover: false, focus: false };
  private waiting: { message: string; options: OporToastOptions } | null = null;
  private readonly timer = new OporPausableTimer(() => this.dismiss());

  show(message: string, options: OporToastOptions = {}): void {
    const { tone = 'green', duration = OPOR_TOAST_MS, action } = options;
    if (!TOAST_TONES.includes(tone)) oporDevWarn(`A toast tone is ${TOAST_TONES.join(', ')} (got "${tone}").`);
    const act = action?.label ? action : null;
    if (!act && this.state()?.action) {
      this.waiting = { message, options };
      return;
    }
    this.waiting = null;
    this.held.hover = false;
    this.held.focus = false;
    this.seq += 1;
    const isPersistent = !!act || tone === 'red';
    this.state.set({ id: this.seq, message, tone, action: act, isPersistent });
    this.timer.clear();
    if (!isPersistent) this.timer.start(duration);
  }

  /** Closes the toast shown (and shows the one that was waiting, if any). */
  dismiss(): void {
    this.timer.clear();
    this.held.hover = false;
    this.held.focus = false;
    this.state.set(null);
    const next = this.waiting;
    this.waiting = null;
    if (next) this.show(next.message, next.options);
  }

  /** Runs the action of the toast shown and closes it. */
  act(): void {
    const action = this.state()?.action;
    this.dismiss();
    action?.run();
  }

  /** The pointer is over the toast, or focus is inside: the timer waits. */
  pause(why: 'hover' | 'focus'): void {
    this.held[why] = true;
    this.timer.pause();
  }

  /** The pointer or focus left: the timer runs again once neither holds it. */
  resume(why: 'hover' | 'focus'): void {
    this.held[why] = false;
    if (!this.held.hover && !this.held.focus) this.timer.resume(OPOR_TOAST_RESUME_MS);
  }

  /** A Toaster is mounted (register) or gone (unregister). */
  register(toaster: object): void {
    this.owners.update((list) => [...list, toaster]);
  }
  unregister(toaster: object): void {
    this.owners.update((list) => list.filter((t) => t !== toaster));
  }

  ngOnDestroy(): void {
    this.timer.clear();
  }
}
