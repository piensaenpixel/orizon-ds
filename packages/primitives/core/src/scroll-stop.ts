import { DestroyRef, afterRenderEffect, inject, signal, type Signal } from '@angular/core';
import { oporFocusables } from './focus';

/**
 * Whether an element scrolls (either axis), so it can take a Tab stop (tabindex 0 and a name) and the keyboard can
 * scroll it. `always`: also when it holds controls (a table that scrolls sideways); else only when nothing inside can
 * take focus. Kept up to date with a ResizeObserver and a MutationObserver; `el` may change (a dialog body that is
 * created on each open), and the observers follow it. Call it in an injection context. Internal.
 */
export function oporScrollStop(el: () => HTMLElement | null | undefined, options: { always?: boolean } = {}): Signal<boolean> {
  const stop = signal(false);
  let ro: ResizeObserver | null = null;
  let mo: MutationObserver | null = null;
  let current: HTMLElement | null = null;
  const disconnect = () => {
    ro?.disconnect();
    mo?.disconnect();
    ro = mo = null;
  };
  afterRenderEffect(() => {
    const node = el() ?? null;
    if (node === current) return;
    disconnect();
    current = node;
    if (!node) {
      stop.set(false);
      return;
    }
    const check = () => {
      const scrolls = node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1;
      stop.set(scrolls && (!!options.always || !oporFocusables(node).length));
    };
    check();
    ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    ro?.observe(node);
    if (node.firstElementChild) ro?.observe(node.firstElementChild);
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(check);
      mo.observe(node, { childList: true, subtree: true });
    }
  });
  inject(DestroyRef).onDestroy(disconnect);
  return stop.asReadonly();
}
