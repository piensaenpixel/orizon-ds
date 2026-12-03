import { DestroyRef, effect, inject, untracked } from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporAnnouncer } from './announcer';
import { oporPlural } from './format';
import { OPOR_SEARCH_MESSAGES } from './messages';

/** How long a result count waits after the last change before it is announced (ms). */
export const OPOR_ANNOUNCE_COUNT_MS = 500;

export interface OporAnnounceCountOptions {
  /** How many results the query finds; undefined says nothing. */
  count: () => number | undefined;
  /** The query: a change starts the wait. */
  query: () => string;
  /** Open state of the layer the search is in: nothing is said while it is closed, nor right when it opens. */
  isShown?: () => boolean;
  /** Says nothing while false (a field the person has not typed in yet, an empty query). */
  when?: () => boolean;
  /** The element that speaks, so a modal dialog around it owns the live region (`oporOwnInModal`). */
  from?: () => Element | null | undefined;
}

/**
 * Announces how many results a search finds ("3 results", "No results", in the language of OporI18n, with the shared
 * `search` strings) once the query or the count has not changed for `OPOR_ANNOUNCE_COUNT_MS`, through `OporAnnouncer`.
 * Nothing on open, nothing while closed, one message per pause. CommandPalette and SearchInput use it. Call it in an
 * injection context.
 */
export function oporAnnounceCount(options: OporAnnounceCountOptions): void {
  const announcer = inject(OporAnnouncer);
  const i18n = inject(OporI18n);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let wasOpen = false;
  effect(() => {
    const open = options.isShown?.() ?? true;
    const count = options.count();
    options.query();
    const allowed = options.when?.() ?? true;
    clearTimeout(timer);
    const justOpened = open && !wasOpen;
    wasOpen = open;
    if (!open || justOpened || !allowed || count === undefined) return;
    untracked(() => {
      timer = setTimeout(() => {
        const m = i18n.messages()[OPOR_SEARCH_MESSAGES];
        const text = count ? oporPlural(count, m.resultsOne, m.resultsOther, i18n.lang()) : m.noResults;
        announcer.announce(text, i18n.langAttribute(), options.from?.() ?? undefined);
      }, OPOR_ANNOUNCE_COUNT_MS);
    });
  });
  inject(DestroyRef).onDestroy(() => clearTimeout(timer));
}
