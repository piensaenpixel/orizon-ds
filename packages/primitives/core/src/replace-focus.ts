import { DOCUMENT, DestroyRef, Injector, afterNextRender, afterRenderEffect, effect, inject, signal, untracked } from '@angular/core';
import { oporFocusables } from './focus';

/**
 * When `key` changes while focus was on a control inside `box` that the change removed, focus moves to the first
 * control of the new content, else to the box, instead of falling to the page. For a tab panel, a dialog step or a
 * list whose content is swapped while focus is inside it. `box` may render later than the caller (inside an `@if`, a
 * template rendered on open): the listeners follow it. Returns whether the key has changed at least once (so a live
 * region can stay quiet on the first render). Call it in an injection context. Internal.
 */
export function oporReplaceFocus(key: () => unknown, box: () => HTMLElement | undefined) {
  const doc = inject(DOCUMENT);
  const injector = inject(Injector);
  const changed = signal(false);
  let last: HTMLElement | null = null;
  let watched: HTMLElement | null = null;
  const onIn = (e: FocusEvent) => (last = e.target as HTMLElement);
  const onOut = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (to && !watched?.contains(to)) last = null;
  };
  const unwatch = () => {
    watched?.removeEventListener('focusin', onIn);
    watched?.removeEventListener('focusout', onOut);
    watched = null;
  };
  // Follows the box: it may appear, change or go after the first render
  afterRenderEffect(() => {
    const node = box() ?? null;
    if (node === watched) return;
    unwatch();
    watched = node;
    node?.addEventListener('focusin', onIn);
    node?.addEventListener('focusout', onOut);
  });
  inject(DestroyRef).onDestroy(unwatch);
  let first = true;
  effect(() => {
    key();
    if (first) {
      first = false;
      return;
    }
    untracked(() => changed.set(true));
    afterNextRender(
      () => {
        const node = box();
        const was = last;
        if (!node || !was || was.isConnected) return;
        const a = doc.activeElement as HTMLElement | null;
        const lost = !a || a === doc.body || !a.isConnected;
        if (!lost) return;
        (oporFocusables(node)[0] || node).focus({ preventScroll: true });
        last = null;
      },
      { injector },
    );
  });
  return changed.asReadonly();
}
