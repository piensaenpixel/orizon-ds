/**
 * An element rendered at the end of the page (a CDK overlay pane, a live region) is outside an open `aria-modal`
 * dialog, so screen readers cannot reach it. This adds its id to the dialog's `aria-owns` while it is shown; call the
 * returned function to take it out again. Does nothing when `from` is not inside an `aria-modal` dialog.
 */
export function oporOwnInModal(from: Element, id: string): () => void {
  const modal = from.closest<HTMLElement>('[aria-modal="true"]');
  if (!modal || !id) return () => undefined;
  const ids = () => (modal.getAttribute('aria-owns') ?? '').split(/\s+/).filter(Boolean);
  if (!ids().includes(id)) modal.setAttribute('aria-owns', [...ids(), id].join(' '));
  return () => {
    const rest = ids().filter((x) => x !== id);
    if (rest.length) modal.setAttribute('aria-owns', rest.join(' '));
    else modal.removeAttribute('aria-owns');
  };
}
