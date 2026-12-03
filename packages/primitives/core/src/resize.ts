import { afterRenderEffect, untracked } from '@angular/core';

type Targets = Element | null | undefined | readonly (Element | null | undefined)[];

/**
 * Runs `measure` after render and whenever one of the elements `targets` returns changes size (a ResizeObserver).
 * Signals read in `targets` re-run it (pass the text whose length matters, or elements that are re-created); `measure`
 * runs untracked, so it may set signals. Nothing runs on the server (after-render hooks do not) or where
 * ResizeObserver is missing, beyond the first measure. The observer's first report of
 * each element is skipped (the measure after render already saw that size). Call it in an injection context; it disconnects on destroy.
 *
 * ```ts
 * oporResize(() => [this.title(), this.titleEl()?.nativeElement], () => this.isCut.set(oporIsCut(this.titleEl()?.nativeElement)));
 * ```
 */
export function oporResize(targets: () => Targets | readonly unknown[], measure: () => void): void {
  afterRenderEffect((onCleanup) => {
    const value = targets();
    const list = (Array.isArray(value) ? value : [value]).filter((e): e is Element => typeof Element !== 'undefined' && e instanceof Element);
    untracked(measure);
    if (!list.length || typeof ResizeObserver === 'undefined') return;
    // The observer reports every element once when it starts watching it: that size was just measured, so skip it
    const seen = new WeakSet<Element>();
    const observer = new ResizeObserver((entries?: readonly ResizeObserverEntry[]) => {
      const isFirstReport = !!entries?.length && entries.every((entry) => !seen.has(entry.target));
      entries?.forEach((entry) => seen.add(entry.target));
      if (!isFirstReport) untracked(measure);
    });
    list.forEach((el) => observer.observe(el));
    onCleanup(() => observer.disconnect());
  });
}

/** Whether an element's text is cut (it ends in an ellipsis): wider content than box, by more than a pixel. */
export function oporIsCut(el: Element | null | undefined): boolean {
  return !!el && el.scrollWidth > el.clientWidth + 1;
}
