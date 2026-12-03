import { DOCUMENT, DestroyRef, Directive, ElementRef, EnvironmentInjector, afterNextRender, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal, untracked } from '@angular/core';
import { oporDevWarn, oporFocus } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_CALLOUT_MESSAGES } from './messages';

/**
 * The live region of a callout. `off` (the default): none. `status`: a polite region, after something the person did
 * ("Connected"). `alert`: interrupts, only for a failure the person caused.
 */
export type OporCalloutLive = 'off' | 'status' | 'alert';

/** How long `said()` keeps the text after an announcement (ms). */
const SAID_MS = 3000;

/** `live` as an attribute: present with no value (`<… live>`) or `true` is `status`; absent or `false` is `off`. */
export function oporCalloutLive(value: unknown): OporCalloutLive {
  if (value === 'alert' || value === 'status' || value === 'off') return value;
  return value === '' || value === true || value === 'true' ? 'status' : 'off';
}

/**
 * Headless callout: whether it shows, its live region and its dismiss action. No template, no styles.
 *
 * - `isVisible` shows it (true by default). With `live`, keep the element rendered and drive it with `isVisible`: the
 *   region stays mounted, and when the callout appears after the first render `said()` holds its text once, for a
 *   hidden element with `role="status"` or `role="alert"` (`liveRole()`). The text is the host's, without what the
 *   component adds itself (`[data-opor-own]`, `.opor-visually-hidden`) and without its actions (`[slot=actions]`).
 *   A change of that text while it shows is said again; `said()` empties a few seconds after each announcement, so a
 *   screen reader that reads the page later does not find it twice.
 * - `messages()` holds the hidden words for each tone (Info, Warning, Success, Error): the UI puts them before the
 *   text and before `said()`, so the tone is never said by colour and icon alone.
 * - `isDismissible`: the component shows a dismiss button named `dismissName()` ("Dismiss" from OporI18n, or
 *   `dismissLabel`) that calls `requestDismiss()`, which emits `(dismiss)`. The page decides whether to hide it. When
 *   it does and focus was inside, focus goes to `focusAfterDismiss`, else back to where it was before it entered the
 *   callout; it warns in development when it has neither.
 *
 * ```html
 * <div oporCalloutPrimitive live #c="oporCalloutPrimitive" [isVisible]="saved()">
 *   <span class="sr-only" [attr.role]="c.liveRole()">{{ c.said() }}</span>
 *   @if (c.isVisible()) { Workflow saved. }
 * </div>
 * ```
 */
@Directive({
  selector: '[oporCalloutPrimitive]',
  exportAs: 'oporCalloutPrimitive',
  host: {
    '[attr.data-hidden]': 'isVisible() ? null : ""',
  },
})
export class OporCalloutPrimitive {
  /** Shows the callout. With `live`, keep it rendered and toggle this so the region can announce it. */
  readonly isVisible = input(true, { transform: booleanAttribute });
  readonly live = input<OporCalloutLive, unknown>('off', { transform: oporCalloutLive });
  /** Adds a dismiss button that emits `dismiss`. */
  readonly isDismissible = input(false, { transform: booleanAttribute });
  /** Names the dismiss button. Default: "Dismiss", in the language of OporI18n. */
  readonly dismissLabel = input<string | null | undefined>(undefined);
  /** Where focus goes once the page hides a dismissed callout (an element, or the id of one). Default: where it was. */
  readonly focusAfterDismiss = input<HTMLElement | string | null | undefined>(undefined);
  /** The dismiss button was pressed. */
  readonly dismiss = output<void>();

  private readonly i18n = inject(OporI18n);
  private readonly doc = inject(DOCUMENT);
  // The app's injector, not this directive's: the callout is usually gone by the time focus moves
  private readonly injector = inject(EnvironmentInjector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The callout's strings in the current language (dismiss, and the words for each tone). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_CALLOUT_MESSAGES]);
  /** `lang` for the library's strings, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** The role of the hidden live region, or null when `live` is off. */
  readonly liveRole = computed(() => {
    const live = this.live();
    return live === 'off' ? null : live;
  });
  /** The dismiss button's name. */
  readonly dismissName = computed(() => this.dismissLabel()?.trim() || this.messages().dismiss);
  /** `lang` for the dismiss button's name, only when it is the library's string in another language than the page's. */
  readonly dismissLang = computed(() => (this.dismissLabel()?.trim() ? null : this.i18n.langAttribute()));

  private readonly text = signal('');
  /** What the live region says: the callout's text, once, when it appears after the first render. */
  readonly said = this.text.asReadonly();

  /** The element focused before focus entered the callout. */
  private before: HTMLElement | null = null;

  constructor() {
    let rendered = false;
    let clear: ReturnType<typeof setTimeout> | undefined;
    let last = '';
    const say = (text: string) => {
      clearTimeout(clear);
      last = text;
      this.text.set(text);
      if (text) clear = setTimeout(() => this.text.set(''), SAID_MS);
    };
    afterRenderEffect(() => {
      const shown = this.isVisible();
      const role = this.liveRole();
      if (!rendered) {
        rendered = true;
        return;
      }
      untracked(() => say(role && shown ? this.readText() : ''));
    });
    // The text changes while it shows (a count, a new error): say it again. Its own parts (the region) do not count
    const observer =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver((records) => {
            if (!rendered || !this.liveRole() || !this.isVisible()) return;
            const own = (n: Node) => !!(n instanceof Element ? n : n.parentElement)?.closest('[data-opor-own]');
            if (records.every((r) => own(r.target))) return;
            const text = this.readText();
            if (text && text !== last) say(text);
          });
    observer?.observe(this.host, { childList: true, subtree: true, characterData: true });
    const remember = (event: FocusEvent) => {
      const from = event.relatedTarget as HTMLElement | null;
      if (from && !this.host.contains(from)) this.before = from;
    };
    this.host.addEventListener('focusin', remember);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(clear);
      observer?.disconnect();
      this.host.removeEventListener('focusin', remember);
    });
  }

  /** The dismiss button was pressed: emits `dismiss`, then, once the page has hidden it, puts focus somewhere useful. */
  requestDismiss(): void {
    const hadFocus = this.host.contains(this.doc.activeElement);
    this.dismiss.emit();
    if (!hadFocus) return;
    afterNextRender(
      () => {
        // Still shown with focus inside: the page kept it, focus stays where it is
        const active = this.doc.activeElement;
        if (this.host.isConnected && this.isVisible() && active && active !== this.doc.body) return;
        const after = this.focusAfterDismiss();
        const target = typeof after === 'string' ? this.doc.getElementById(after) : (after ?? null);
        const to = target ?? (this.before?.isConnected ? this.before : null);
        if (to) oporFocus(to);
        else oporDevWarn('A dismissed Callout had focus and nowhere to send it: set focusAfterDismiss.', this.host);
      },
      { injector: this.injector },
    );
  }

  private readText(): string {
    const clone = this.host.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-opor-own], .opor-visually-hidden, [slot=actions]').forEach((n) => n.remove());
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }
}
