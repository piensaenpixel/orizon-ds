import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, untracked } from '@angular/core';
import { OporAnnouncer, oporBlockWhileInactive, oporDevWarn } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_BUTTON_MESSAGES } from './messages';

/** The `type` of a native button. */
export type OporButtonType = 'button' | 'submit' | 'reset';

/**
 * Headless button behaviour for a native `<button>` or `<a>`: no template, no styles.
 *
 * - `type` defaults to `"button"` on a `<button>`, so it never submits a form by accident. Pass `"submit"` to submit.
 * - `loading` is the state to use while an action runs, rather than `disabled`: the control keeps focus and stays in
 *   the tab order, gets `aria-disabled="true"`, ignores activation (click, Enter, implicit form submission) and
 *   announces "Working…" and then "Done" in a polite live region (`OporAnnouncer`, strings from `OporI18n`).
 *   `isSilent` leaves those two out when the component around the button says the state itself (AiPrompt).
 * - `disabled` is for an action that is not available at all. A `<button>` gets the native `disabled`. An `<a>` cannot
 *   be disabled natively: it gets `aria-disabled="true"`, leaves the tab order and ignores click, middle click and Enter.
 * - `isDisabledInteractive` with `disabled`: disabled but focusable. It keeps `aria-disabled="true"` and its place in
 *   the tab order and ignores activation, as while loading, so a tooltip on the control itself can say why ("Coming
 *   soon"). Use it whenever a disabled control needs an explanation.
 *
 * Activation is swallowed in the capture phase on the element itself, before any `(click)` handler of the consumer
 * runs. `data-loading` and `data-disabled` on the host carry the state for styles and test harnesses.
 *
 * In development it warns about an `<a>` without `href` (use a `<button>`) and a control without an accessible name.
 *
 * ```html
 * <button oporButtonPrimitive [loading]="saving()" (click)="save()">Save</button>
 * ```
 */
@Directive({
  selector: '[oporButtonPrimitive]',
  exportAs: 'oporButtonPrimitive',
  host: {
    '[attr.type]': 'isNativeButton ? type() : null',
    '[attr.disabled]': 'isNativeButton && disabled() && !isDisabledInteractive() ? "" : null',
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.tabindex]': '!isNativeButton && disabled() && !isDisabledInteractive() ? -1 : null',
    '[attr.data-loading]': 'loading() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
})
export class OporButtonPrimitive {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  /** With `disabled`: stays focusable (aria-disabled, in the tab order) and ignores activation. */
  readonly isDisabledInteractive = input(false, { transform: booleanAttribute });
  readonly type = input<OporButtonType>('button');
  /** Does not announce "Working…" and "Done": the component around it says the state (AiPrompt's send button). */
  readonly isSilent = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly announcer = inject(OporAnnouncer);
  private readonly i18n = inject(OporI18n);

  /** A `<button>` (native disabled and type) rather than an `<a>`. */
  readonly isNativeButton = this.host.tagName === 'BUTTON';

  /** The control does not act on activation: disabled or loading. */
  readonly isInactive = computed(() => this.disabled() || this.loading());

  /** A native disabled button needs no aria-disabled; a loading one, a disabled link and a focusable disabled one do. */
  protected readonly ariaDisabled = computed(() =>
    this.loading() || (this.disabled() && (!this.isNativeButton || this.isDisabledInteractive())) ? 'true' : null,
  );

  constructor() {
    // Before the consumer's (click): a native button's keys become that click; a link's Enter is blocked too
    oporBlockWhileInactive(this.host, this.isInactive, ['click', 'auxclick', 'keydown'], (event) => event instanceof KeyboardEvent && (event.key !== 'Enter' || this.isNativeButton));

    // Says when it starts and when it is done; nothing on the first render unless it starts loading
    let wasLoading = false;
    effect(() => {
      const loading = this.loading();
      if (loading === wasLoading) return;
      wasLoading = loading;
      untracked(() => {
        if (this.isSilent()) return;
        const messages = this.i18n.messages()[OPOR_BUTTON_MESSAGES];
        this.announcer.announce(loading ? messages.loading : messages.done, this.i18n.langAttribute(), this.host);
      });
    });

    afterNextRender(() => {
      if (!this.isNativeButton && !this.host.hasAttribute('href')) {
        oporDevWarn('An <a> without href is not a link: use a <button> for an action.', this.host);
      }
      const named = ['aria-label', 'aria-labelledby', 'title'].some((a) => this.host.getAttribute(a)?.trim());
      if (!named && !this.host.textContent?.trim()) {
        oporDevWarn('This button has no accessible name: give it text or an aria-label.', this.host);
      }
    });
  }
}
