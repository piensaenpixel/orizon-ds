/** The items in document order, whatever order they registered in (RovingChoice, StepList). */
export function oporInDocumentOrder<I extends { element: HTMLElement }>(list: readonly I[]): I[] {
  return [...list].sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

/** A count worth showing: not empty and not zero (NavItem, NavGroup). */
export function oporHasCount(count: number | string | null | undefined): boolean {
  return count !== undefined && count !== null && count !== '' && count !== 0 && count !== '0';
}
