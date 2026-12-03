import { DestroyRef, inject } from '@angular/core';

/**
 * Swallows `events` on `host` while `isInactive()` (disabled-interactive, loading): in the capture phase on the element
 * itself, so it runs before any handler of the consumer's, which `host: {}` cannot register. `except` lets an event
 * through (Button lets a native button's keys through: the browser turns them into the click it already blocks).
 * Call it in an injection context: the listeners go on destroy.
 */
export function oporBlockWhileInactive(
  host: HTMLElement,
  isInactive: () => boolean,
  events: readonly string[] = ['click', 'auxclick'],
  except: (event: Event) => boolean = () => false,
): void {
  const block = (event: Event) => {
    if (!isInactive() || except(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  events.forEach((type) => host.addEventListener(type, block, true));
  inject(DestroyRef).onDestroy(() => events.forEach((type) => host.removeEventListener(type, block, true)));
}
