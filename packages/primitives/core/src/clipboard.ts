import { DestroyRef, Injectable, inject, signal, type Signal } from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_COPY_MESSAGES } from './messages';
import { OporToastStack } from './toast';

/** How long "Copied" shows after a copy (ms). */
export const OPOR_COPIED_MS = 1400;

/**
 * Copies text to the clipboard. `copy(text)` resolves to true once the text is there; when it fails (no clipboard API,
 * permission denied) it shows a red toast that says to copy by hand, in the language of OporI18n, and resolves to
 * false. "Copied" must never show for a copy that did not happen: wait for the promise.
 */
@Injectable({ providedIn: 'root' })
export class OporClipboard {
  private readonly toasts = inject(OporToastStack);
  private readonly i18n = inject(OporI18n);

  copy(text: unknown): Promise<boolean> {
    const failed = () => {
      this.toasts.show(this.i18n.messages()[OPOR_COPY_MESSAGES].failed, { tone: 'red' });
      return false;
    };
    const clip = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clip?.writeText) return Promise.resolve(failed());
    return clip.writeText(String(text ?? '')).then(() => true, failed);
  }
}

/** What a copy control needs: the copy, and `copied` for a moment after one that worked. */
export interface OporCopied {
  /** True for `OPOR_COPIED_MS` after a copy that worked: show "Copied" and put it in a status region. */
  readonly copied: Signal<boolean>;
  copy(text: string): Promise<boolean>;
}

/**
 * The state of a copy control (CopyInline, CodeBlock's Copy). A second copy while "Copied" shows clears it first, so
 * screen readers hear it again. Call it in an injection context: the timers are cleared on destroy.
 */
export function oporCopied(ms = OPOR_COPIED_MS): OporCopied {
  const clipboard = inject(OporClipboard);
  const copied = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let alive = true;
  inject(DestroyRef).onDestroy(() => {
    alive = false;
    clearTimeout(timer);
  });
  const show = () => {
    copied.set(true);
    timer = setTimeout(() => alive && copied.set(false), ms);
  };
  return {
    copied: copied.asReadonly(),
    copy: (text) =>
      clipboard.copy(text).then((ok) => {
        if (!ok || !alive) return ok;
        clearTimeout(timer);
        if (copied()) {
          copied.set(false);
          timer = setTimeout(() => alive && show(), 50);
        } else show();
        return ok;
      }),
  };
}

/** The clipboard strings' group in `OporI18n.messages()` (copy, copied, failed, download). */
export { OPOR_COPY_MESSAGES };
