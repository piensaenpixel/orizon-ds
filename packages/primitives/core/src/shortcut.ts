import { DOCUMENT, DestroyRef, inject } from '@angular/core';

/** A key combination, matched on `KeyboardEvent.code` (the physical key, so it works on every keyboard layout). */
export interface OporShortcutKeys {
  code: string;
  altKey?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

/** Alt+Shift+T: moves focus to the action of what just appeared (a toast's Undo), from anywhere on the page. */
export const OPOR_FOCUS_ACTION_SHORTCUT: OporShortcutKeys = { code: 'KeyT', altKey: true, shiftKey: true };

/** Whether `event` is exactly that combination (no other modifier held). */
export function oporIsShortcut(event: KeyboardEvent, keys: OporShortcutKeys): boolean {
  return (
    event.code === keys.code &&
    event.altKey === !!keys.altKey &&
    event.shiftKey === !!keys.shiftKey &&
    event.ctrlKey === !!keys.ctrlKey &&
    event.metaKey === !!keys.metaKey
  );
}

/**
 * Listens for a page-wide shortcut on the document while the caller lives. `run` returns true when it handled the
 * press (its default is then prevented), false to let it through (nothing to focus). Call it in an injection context.
 * A listener on the document has no `host` metadata to go in: hence addEventListener, removed on destroy.
 */
export function oporShortcut(keys: OporShortcutKeys, run: (event: KeyboardEvent) => boolean): void {
  const doc = inject(DOCUMENT);
  const listener = (event: KeyboardEvent) => {
    if (oporIsShortcut(event, keys) && run(event)) event.preventDefault();
  };
  doc.addEventListener('keydown', listener);
  inject(DestroyRef).onDestroy(() => doc.removeEventListener('keydown', listener));
}
