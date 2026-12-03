import { DOCUMENT, DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input } from '@angular/core';
import { oporDevWarn, oporIdList, oporReducedMotion, oporScrollStop } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_CHAT_MESSAGES } from './messages';

/** How close to the end (px) the log still counts as at the end, so new content scrolls it. */
export const OPOR_CHAT_FOLLOW_PX = 48;

/** Who said a message. */
export type OporChatFrom = 'assistant' | 'user';

/** Where focus goes when the suggestion that had it disappears: an element, or a function that returns one. */
export type OporChatReturnFocus = { focus(options?: FocusOptions): void } | (() => { focus(options?: FocusOptions): void } | null | undefined) | null | undefined;

/**
 * Headless chat log: the scrolling conversation. No template, no styles. Put it on the element that scrolls; inside
 * it, `[oporChatRegion]` marks the log (the messages) and `[oporChatSuggestions]` what you can ask next.
 *
 * - The log is a `role="log"` named by `label` (or `labelledBy`, ids), so each new message is read once it arrives.
 *   It is the one live region of the library that is not `OporAnnouncer`: the log is the content. It warns in
 *   development without a name.
 * - It follows the newest message (at once with reduced motion, and on the first render): a message added, or one
 *   that grows (streaming, wrapping), scrolls it to the end, but only while it is already at the end. Scrolled up to
 *   read, it stays where it is until you scroll back down.
 * - When it scrolls and holds nothing focusable, it takes a Tab stop (`role="group"`), so the keyboard can scroll it
 *   (`oporScrollStop`). The name goes on one element only: the group while it is a Tab stop, else the log.
 * - Pair it with an AiPrompt that has `hasLiveLog`: the log says the answer and the thinking dots, so the prompt does
 *   not also say "Working…" and "Done".
 * - `isThinking`: the UI draws the assistant's dots at the end of the log.
 * - `returnFocus`: where focus goes when the suggestion you used disappears (usually the prompt), instead of the page.
 */
@Directive({
  selector: '[oporChatLogPrimitive]',
  exportAs: 'oporChatLogPrimitive',
  host: {
    '[attr.tabindex]': 'scrollStop() ? 0 : null',
    '[attr.role]': 'scrollStop() ? "group" : null',
    // The name goes on the log, and on the scroller only while it is a Tab stop
    '[attr.aria-label]': 'scrollStop() ? ariaLabel() : null',
    '[attr.aria-labelledby]': 'scrollStop() ? ariaLabelledBy() : null',
  },
})
export class OporChatLogPrimitive {
  /** Names the conversation ("Conversation with Acme support"). Required unless `labelledBy` points at a heading. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name the conversation (a visible heading). */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** The assistant is writing: the dots go at the end of the log. */
  readonly isThinking = input(false, { transform: booleanAttribute });
  /** Where focus goes when the suggestion you used disappears (the prompt). */
  readonly returnFocus = input<OporChatReturnFocus>(undefined);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** It is at (or near) the end: new content scrolls it to the end. False once you scroll up to read. */
  private following = true;
  private lastTop = 0;
  /** It scrolls with nothing focusable inside: it takes a Tab stop. */
  readonly scrollStop = oporScrollStop(() => this.host);
  readonly ariaLabelledBy = computed(() => oporIdList(this.labelledBy()));
  readonly ariaLabel = computed(() => (this.ariaLabelledBy() ? null : this.label()?.trim() || null));

  constructor() {
    afterNextRender(() => {
      if (!this.ariaLabel() && !this.ariaLabelledBy()) oporDevWarn('A ChatLog needs a label that names the conversation.', this.host);
      this.scrollToEnd(true);
    });
    // Near the end it follows; scrolling up leaves it. Moving down (a smooth scroll to the end) never stops it.
    const onScroll = () => {
      const top = this.host.scrollTop;
      const fromEnd = this.host.scrollHeight - top - this.host.clientHeight;
      if (fromEnd <= OPOR_CHAT_FOLLOW_PX) this.following = true;
      else if (top < this.lastTop) this.following = false;
      this.lastTop = top;
    };
    this.host.addEventListener('scroll', onScroll, { passive: true });
    inject(DestroyRef).onDestroy(() => this.host.removeEventListener('scroll', onScroll));
  }

  /** New content in the log: scrolls to the end only while it follows (it was at the end). */
  followEnd(): void {
    if (this.following) this.scrollToEnd();
  }

  /** Scrolls to the newest message: smoothly, or at once on the first render and with reduced motion. */
  scrollToEnd(isFirst = false): void {
    const top = this.host.scrollHeight;
    if (typeof this.host.scrollTo === 'function') this.host.scrollTo({ top, behavior: isFirst || oporReducedMotion() ? 'auto' : 'smooth' });
    else this.host.scrollTop = top;
  }

  /** Moves focus to `returnFocus`. */
  focusReturn(): void {
    const target = this.returnFocus();
    const to = typeof target === 'function' ? target() : target;
    to?.focus({ preventScroll: true });
  }
}

/**
 * The log inside a `[oporChatLogPrimitive]`: `role="log"` (polite), named like the chat log unless the chat log is a
 * Tab stop (then the scroller carries the name). A message added to it, or text that changes in it, scrolls the chat
 * log to the end while it follows.
 */
@Directive({
  selector: '[oporChatRegion]',
  exportAs: 'oporChatRegion',
  host: {
    role: 'log',
    'aria-live': 'polite',
    '[attr.aria-label]': 'chat.scrollStop() ? null : chat.ariaLabel()',
    '[attr.aria-labelledby]': 'chat.scrollStop() ? null : chat.ariaLabelledBy()',
  },
})
export class OporChatRegionPrimitive {
  protected readonly chat = inject(OporChatLogPrimitive);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: MutationObserver | null = null;
    afterNextRender(() => {
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(() => this.chat.followEnd());
      // subtree and characterData: a message that streams in or wraps into more lines counts too
      observer.observe(host, { childList: true, subtree: true, characterData: true });
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/**
 * The suggestions after the log (Chips to ask something), outside it, so they are not read as part of the
 * conversation and can come and go without being announced. When the suggestion that had focus disappears (it was
 * used), focus goes to the chat log's `returnFocus`.
 */
@Directive({
  selector: '[oporChatSuggestions]',
  exportAs: 'oporChatSuggestions',
  host: {
    '(focusin)': 'focusIn($event)',
    '(focusout)': 'leave($event)',
  },
})
export class OporChatSuggestionsPrimitive {
  private readonly chat = inject(OporChatLogPrimitive);
  private readonly doc = inject(DOCUMENT);
  /** The suggestion that has focus, kept while it is removed (used), so focus can go to `returnFocus`. */
  private focused: Element | null = null;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: MutationObserver | null = null;
    afterNextRender(() => {
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(() => this.restore());
      observer.observe(host, { childList: true, subtree: true });
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }

  protected focusIn(event: FocusEvent): void {
    this.focused = event.target as Element | null;
  }

  /**
   * Focus left a suggestion. It is forgotten, so a later change in the suggestions never moves focus, unless the
   * suggestion itself is being removed (it was used): a removed element loses focus with no relatedTarget and is no
   * longer in the page a moment later.
   */
  protected leave(event: FocusEvent): void {
    const target = event.target as Element | null;
    if (event.relatedTarget || !target) {
      this.focused = null;
      return;
    }
    queueMicrotask(() => {
      if (this.focused === target && target.isConnected) this.focused = null;
    });
  }

  /** Restores focus only when the focused suggestion was removed and focus fell to the page. */
  private restore(): void {
    const focused = this.focused;
    if (!focused || focused.isConnected) return;
    this.focused = null;
    const active = this.doc.activeElement;
    if (active && active !== this.doc.body && active.isConnected) return;
    this.chat.focusReturn();
  }
}

/**
 * Headless chat message: one turn of the conversation. No template, no styles.
 *
 * - `from`: `assistant` (the default) or `user`; on `data-from` for styles.
 * - `who()` is what a screen reader hears first ("Assistant", "You"): the UI writes it, hidden, before the text, in the
 *   language of `OporI18n` (`langAttribute()`). `author` replaces it ("Acme support"), in the page's language.
 * - `isThinking`: the assistant is writing; the UI draws the dots and says `messages().thinking`.
 */
@Directive({
  selector: '[oporChatMessagePrimitive]',
  exportAs: 'oporChatMessagePrimitive',
  host: {
    '[attr.data-from]': 'shownFrom()',
    '[attr.data-thinking]': 'isThinking() ? "" : null',
  },
})
export class OporChatMessagePrimitive {
  readonly from = input<OporChatFrom>('assistant');
  /** Who said it, when it is not "Assistant" or "You" ("Acme support"). */
  readonly author = input<string | null | undefined>(undefined);
  /** The assistant is writing: the dots instead of the text. */
  readonly isThinking = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  /** The chat strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_CHAT_MESSAGES]);
  /** `from`, with anything unknown read as the assistant. */
  readonly shownFrom = computed<OporChatFrom>(() => (this.from() === 'user' ? 'user' : 'assistant'));
  /** Who said it: `author`, else "You" or "Assistant". */
  readonly who = computed(() => this.author()?.trim() || (this.shownFrom() === 'user' ? this.messages().you : this.messages().assistant));
  /** `lang` for the library's own text (who, thinking), when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;
  /** `lang` for `who()`: none when `author` gives it (the consumer's text). */
  readonly whoLang = computed(() => (this.author()?.trim() ? null : this.langAttribute()));
}
