import { DestroyRef, afterRenderEffect, inject, signal, type Signal } from '@angular/core';

/**
 * Whether an element holds content someone can read: a text node with something in it, or an element that is not
 * one of the component's own decorations (`data-opor-own`, `.opor-visually-hidden`). Kept up to date with a MutationObserver,
 * so content that arrives later (an @if in the consumer's template) counts too. `root` may change (a viewChild inside
 * an @if or a template outlet that is re-created): the observer follows the current element. Call it in an injection
 * context. Internal: for components that change their look when they have text (Checkbox, ListRow…).
 */
export function oporHasContent(root: () => HTMLElement | null | undefined): Signal<boolean> {
  const has = signal(false);
  const check = (el: HTMLElement) =>
    Array.from(el.childNodes).some((n) => {
      if (n.nodeType === Node.TEXT_NODE) return !!n.textContent?.trim();
      if (n.nodeType !== Node.ELEMENT_NODE) return false;
      const e = n as HTMLElement;
      return !e.hasAttribute('data-opor-own') && !e.classList.contains('opor-visually-hidden');
    });
  let observer: MutationObserver | null = null;
  let current: HTMLElement | null = null;
  afterRenderEffect(() => {
    const el = root() ?? null;
    if (el === current) return;
    // The old element's pending records go with it: content that moved out of it must not flip the answer back
    observer?.disconnect();
    observer = null;
    current = el;
    if (!el) {
      has.set(false);
      return;
    }
    has.set(check(el));
    if (typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(() => has.set(check(el)));
    observer.observe(el, { childList: true, characterData: true, subtree: true });
  });
  inject(DestroyRef).onDestroy(() => observer?.disconnect());
  return has.asReadonly();
}

/** The visible text of an element, without the parts that match `skip` (its own buttons). Internal. */
export function oporTextOf(el: HTMLElement, skip?: string): string {
  const clone = el.cloneNode(true) as HTMLElement;
  if (skip) clone.querySelectorAll(skip).forEach((n) => n.remove());
  clone.querySelectorAll('.opor-visually-hidden').forEach((n) => n.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}
