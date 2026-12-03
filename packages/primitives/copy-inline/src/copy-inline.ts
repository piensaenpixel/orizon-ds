import { Directive, ElementRef, computed, effect, inject, input, output, untracked } from '@angular/core';
import { OPOR_COPY_MESSAGES, OporAnnouncer, oporCopied } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * Headless copy button for a value on one line (a connection string, a SQL_ID): no template, no styles. Put it on a
 * native `<button>`.
 *
 * - A click copies `text` (`oporCopied`, `OporClipboard`). Only a copy that worked turns `copied()` on for a moment and
 *   announces "Copied" in the library's polite live region (`OporAnnouncer`, in the language of `OporI18n`); a copy
 *   that failed shows a red toast that says to copy by hand. `(copied)` gives the text after a copy that worked.
 * - Its name is `name()`: `label` ("Copy connection string"), else "Copy". It does not bind aria-label itself, so it
 *   can sit on a button that names itself (IconButton's `label`); on a plain button bind `[attr.aria-label]="name()"`.
 *   The name never changes to "Copied": the state is announced, not put in the name.
 * - `describedBy`: ids of text that says more ("Copy the key now: you won't see it again"), on aria-describedby.
 *
 * `type="button"`, so it never submits a form. `data-copied` carries the state for styles and test harnesses.
 *
 * ```html
 * <button oporCopyInlinePrimitive #copy="oporCopyInlinePrimitive" [text]="dsn" [attr.aria-label]="copy.name()">…</button>
 * ```
 */
@Directive({
  selector: 'button[oporCopyInlinePrimitive]',
  exportAs: 'oporCopyInlinePrimitive',
  host: {
    type: 'button',
    '[attr.aria-describedby]': 'describedBy() || null',
    '[attr.data-copied]': 'isCopied() ? "" : null',
    '(click)': 'copy()',
  },
})
export class OporCopyInlinePrimitive {
  /** The value to copy. */
  readonly text = input.required<string>();
  /** The name of the button ("Copy connection string"). Default: "Copy", in the language of OporI18n. */
  readonly label = input<string | null | undefined>(undefined);
  /** Ids of text that describes the copy (aria-describedby). */
  readonly describedBy = input<string | null | undefined>(undefined);
  /** The text, after a copy that worked. */
  readonly copied = output<string>();

  private readonly i18n = inject(OporI18n);
  private readonly announcer = inject(OporAnnouncer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly state = oporCopied();

  /** The clipboard strings in the current language (copy, copied). */
  readonly messages = computed(() => this.i18n.messages()[OPOR_COPY_MESSAGES]);
  /** The button's accessible name: `label`, else "Copy". */
  readonly name = computed(() => this.label()?.trim() || this.messages().copy);
  /** True for a moment after a copy that worked. */
  readonly isCopied = this.state.copied;

  constructor() {
    // Says "Copied" each time a copy works (oporCopied turns it off and on again for a second copy)
    effect(() => {
      if (!this.isCopied()) return;
      untracked(() => this.announcer.announce(this.messages().copied, this.i18n.langAttribute(), this.host));
    });
  }

  /** Copies `text`, as a click does. Resolves to true once it is on the clipboard. */
  copy(): Promise<boolean> {
    const text = this.text();
    return this.state.copy(text).then((ok) => {
      if (ok) this.copied.emit(text);
      return ok;
    });
  }
}
