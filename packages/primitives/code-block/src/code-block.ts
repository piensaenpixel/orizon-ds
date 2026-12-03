import { DOCUMENT, Directive, ElementRef, computed, inject, input, output } from '@angular/core';
import { OPOR_COPY_MESSAGES, OporAnnouncer, oporCopied, oporDownloadText, oporId } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * Headless code block: a titled piece of code that can be copied and, given a `filename`, downloaded. `@opor/ui/code-block`
 * draws it.
 *
 * - `title` names the block (its heading). Bind `titleId` as the heading's id and as `aria-describedby` on Copy and
 *   Download, so "Copy, install.sh" and "Copy, grants.sql" can be told apart.
 * - `copy()` copies `code` (`OporClipboard`: a red toast when it fails). After a copy that worked it announces "Copied"
 *   in the library's polite live region (`OporAnnouncer`, in the language of `OporI18n`) and `isCopied()` is true for a
 *   moment: show "Copied" on the button. `(copied)` fires with the text.
 * - `download()` saves `code` as `filename` (`oporDownloadText`). Without `filename` there is nothing to download.
 * - `messages()`: Copy, Copied and Download in the language of OporI18n (the `copy` group of core).
 *
 * The host's native `title` attribute is removed: `title` is the block's heading, not a tooltip.
 */
@Directive({
  selector: '[oporCodeBlockPrimitive]',
  exportAs: 'oporCodeBlockPrimitive',
  host: { '[attr.title]': 'null' },
})
export class OporCodeBlockPrimitive {
  /** The block's heading ("install.sh"). */
  readonly title = input.required<string>();
  readonly code = input.required<string>();
  /** The name of the downloaded file ("install.sh"). Unset: no Download. */
  readonly filename = input<string | null | undefined>(undefined);
  /** Fires with the text once a copy worked (a step that is done once its script is copied). */
  readonly copied = output<string>();

  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly announcer = inject(OporAnnouncer);
  private readonly i18n = inject(OporI18n);
  private readonly copier = oporCopied();

  /** The id of the heading. */
  readonly titleId = oporId('opor-code-block-title');
  readonly isCopied = this.copier.copied;
  readonly hasDownload = computed(() => !!this.filename()?.trim());
  readonly messages = computed(() => this.i18n.messages()[OPOR_COPY_MESSAGES]);
  /** `lang` for those strings, only when it differs from the page's: bind it on Copy and Download. */
  readonly langAttribute = this.i18n.langAttribute;

  copy(): Promise<boolean> {
    const text = this.code() ?? '';
    return this.copier.copy(text).then((ok) => {
      if (ok) {
        this.announcer.announce(this.messages().copied, this.langAttribute(), this.host);
        this.copied.emit(text);
      }
      return ok;
    });
  }

  download(): void {
    const name = this.filename()?.trim();
    if (name) oporDownloadText(this.doc, name, this.code() ?? '');
  }
}
