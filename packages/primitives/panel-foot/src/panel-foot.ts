import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, output, untracked } from '@angular/core';
import { OporAnnouncer, oporDevWarn, oporFocus, oporReplaceFocus } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_PANEL_FOOT_MESSAGES } from './messages';

/**
 * Headless result swap: a control replaced by its result keeps the person's place. No template, no styles. Put it on
 * the element that wraps what is swapped.
 *
 * - `swapKey` changes with each state ('idle' → 'form' → 'done'). When it changes while focus was on a control that
 *   the change removed, focus moves to the first control of the new content, else to the host (`oporReplaceFocus`;
 *   the host takes `tabindex="-1"` while it has a key).
 * - `announce` ("Ticket DBA-1287 created") is said through `OporAnnouncer` each time the key changes, never on the
 *   first render.
 * - Without a `swapKey` (undefined) it does nothing: a footer that never swaps.
 */
@Directive({
  selector: '[oporResultSwapPrimitive]',
  exportAs: 'oporResultSwapPrimitive',
  host: {
    '[attr.tabindex]': 'isSwapping() ? -1 : null',
    '[attr.data-swapping]': 'isSwapping() ? "" : null',
  },
})
export class OporResultSwapPrimitive {
  /** Changes with each state of the content; undefined turns the swap off. */
  readonly swapKey = input<unknown>(undefined);
  /** Said when the key changes ("Marked as expected"). */
  readonly announce = input<string | null | undefined>(undefined);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly announcer = inject(OporAnnouncer);
  /** It has a key: its content is swapped. */
  readonly isSwapping = computed(() => this.swapKey() !== undefined);
  /** The key has changed at least once. */
  readonly hasChanged = oporReplaceFocus(this.swapKey, () => (this.isSwapping() ? this.host : undefined));

  constructor() {
    let isFirst = true;
    effect(() => {
      this.swapKey();
      if (isFirst) {
        isFirst = false;
        return;
      }
      untracked(() => {
        const text = this.announce()?.trim();
        if (text && this.isSwapping()) this.announcer.announce(text, null, this.host);
      });
    });
  }
}

/**
 * Headless short form that opens in place in a footer ("Mark as expected" → a field with Save and Cancel). No template,
 * no styles. Put it on a native `<form>`, named with `aria-label`.
 *
 * - Once rendered, focus goes to its first field.
 * - Submit (Enter in a field, or the submit button) emits `(submitted)` only when `isSubmittable`; the page never
 *   reloads (the default is prevented).
 * - Escape emits `(cancelled)` without closing the surface around it (it stops there), while `isCancelable`.
 * - `submitName()` and `cancelName()`: `submitLabel` and `cancelLabel`, else "Save" and "Cancel" in the language of
 *   `OporI18n` (`langAttribute()` for them).
 */
@Directive({
  selector: 'form[oporFootFormPrimitive]',
  exportAs: 'oporFootFormPrimitive',
  host: {
    '(submit)': 'submit($event)',
    '(keydown)': 'keydown($event)',
  },
})
export class OporFootFormPrimitive {
  /** It can be sent (the field is filled). */
  readonly isSubmittable = input(true, { transform: booleanAttribute });
  /** It has Cancel, and Escape cancels. */
  readonly isCancelable = input(true, { transform: booleanAttribute });
  /** The submit button's text. Default: "Save". */
  readonly submitLabel = input<string | null | undefined>(undefined);
  /** The cancel button's text. Default: "Cancel". */
  readonly cancelLabel = input<string | null | undefined>(undefined);
  /** Submitted while `isSubmittable`. */
  readonly submitted = output<SubmitEvent>();
  /** Cancel or Escape. */
  readonly cancelled = output<void>();

  private readonly host = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly i18n = inject(OporI18n);
  private readonly messages = computed(() => this.i18n.messages()[OPOR_PANEL_FOOT_MESSAGES]);
  readonly submitName = computed(() => this.submitLabel()?.trim() || this.messages().save);
  readonly cancelName = computed(() => this.cancelLabel()?.trim() || this.messages().cancel);
  /** `lang` for the submit button, when its text is the library's and differs from the page's. */
  readonly submitLang = computed(() => (this.submitLabel()?.trim() ? null : this.i18n.langAttribute()));
  /** `lang` for the cancel button, when its text is the library's and differs from the page's. */
  readonly cancelLang = computed(() => (this.cancelLabel()?.trim() ? null : this.i18n.langAttribute()));

  constructor() {
    afterNextRender(() => {
      const first = this.host.querySelector<HTMLElement>(
        'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [data-opor-prompt-field]:not([disabled])',
      );
      if (first) oporFocus(first);
      const named = ['aria-label', 'aria-labelledby'].some((a) => this.host.getAttribute(a)?.trim());
      if (!named) oporDevWarn('A FootForm needs an aria-label that says what it does ("Mark as expected").', this.host);
    });
  }

  /** Cancels, as the Cancel button and Escape do. */
  cancel(): void {
    if (this.isCancelable()) this.cancelled.emit();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.isSubmittable()) this.submitted.emit(event as SubmitEvent);
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.key !== 'Escape' || !this.isCancelable()) return;
    event.preventDefault();
    event.stopPropagation();
    this.cancelled.emit();
  }
}
