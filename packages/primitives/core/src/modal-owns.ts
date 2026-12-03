/**
 * An element rendered at the end of the page (a CDK overlay pane, a live region) is outside an open `aria-modal`
 * dialog, so screen readers cannot reach it. This adds its id to the dialog's `aria-owns` while it is shown; call the
 * returned function to take it out again.
 *
 * The dialog is the `aria-modal` element around `from`, or, when `from` is inside a layer at the end of the page that
 * a dialog already owns (a MultiSelect panel opened from a Modal), that dialog. Does nothing when neither is found.
 */
export function oporOwnInModal(from: Element, id: string): () => void {
  const modal = modalOf(from);
  if (!modal || !id) return () => undefined;
  const ids = () => owned(modal);
  if (!ids().includes(id)) modal.setAttribute('aria-owns', [...ids(), id].join(' '));
  return () => {
    const rest = ids().filter((x) => x !== id);
    if (rest.length) modal.setAttribute('aria-owns', rest.join(' '));
    else modal.removeAttribute('aria-owns');
  };
}

const owned = (el: Element) => (el.getAttribute('aria-owns') ?? '').split(/\s+/).filter(Boolean);

function modalOf(from: Element): HTMLElement | null {
  const around = from.closest<HTMLElement>('[aria-modal="true"]');
  if (around) return around;
  if (!from.closest('.cdk-overlay-pane')) return null;
  const modals = [...from.ownerDocument.querySelectorAll<HTMLElement>('[aria-modal="true"]')];
  for (let el: Element | null = from; el; el = el.parentElement) {
    const id = el.id;
    if (!id) continue;
    const owner = modals.find((m) => owned(m).includes(id));
    if (owner) return owner;
  }
  return null;
}
