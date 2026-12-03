// Focus helpers for the overlays (Menu, Popover, MultiSelect, dialogs) and lists: behaviour only.

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'iframe',
  'summary',
  'audio[controls]',
  'video[controls]',
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
].join(', ');
const EDITABLE = '[contenteditable]:not([contenteditable="false"])';

function isHidden(el: HTMLElement): boolean {
  if (el.closest('[inert], [hidden]')) return true;
  // checkVisibility covers display:none, visibility:hidden and content-visibility; jsdom does not have it
  return typeof el.checkVisibility === 'function' ? !el.checkVisibility({ visibilityProperty: true }) : false;
}

function isDisabled(el: HTMLElement): boolean {
  if (el.matches(':disabled')) return true;
  // A control in a disabled fieldset is disabled, except inside that fieldset's first legend
  const fieldset = el.closest('fieldset[disabled]');
  return !!fieldset && !fieldset.querySelector(':scope > legend')?.contains(el);
}

/** The controls inside `node` that Tab reaches, in order (skipping disabled, inert and hidden parts). */
export function oporFocusables(node: Element | null | undefined): HTMLElement[] {
  if (!node) return [];
  return Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => {
    // An editable region is in the tab order unless it says otherwise (some engines report tabIndex -1 for it)
    const editable = el.matches(EDITABLE) && !el.hasAttribute('tabindex');
    if ((!editable && el.tabIndex < 0) || isDisabled(el) || isHidden(el)) return false;
    // Only the first summary of an open-or-closed details is the toggle
    if (el.localName === 'summary') return el.parentElement?.localName === 'details' && el.parentElement.querySelector(':scope > summary') === el;
    return true;
  });
}

/** Focus without scrolling the page. */
export function oporFocus(el: HTMLElement | null | undefined): void {
  el?.focus({ preventScroll: true });
}

/**
 * Tab out of a layer that lives at the end of the page (a CDK overlay pane): the browser's own Tab would leave the
 * page from its last control. Tab out moves to the next control after the trigger, Shift+Tab out goes back to the
 * trigger. Inside a dialog the search stays in that dialog. Returns true when it moved focus (the caller then closes).
 */
export function oporTabOut(event: KeyboardEvent, layer: HTMLElement, trigger: HTMLElement | null): boolean {
  const items = oporFocusables(layer);
  const at = layer.ownerDocument.activeElement as HTMLElement | null;
  const edge = event.shiftKey ? items[0] : items[items.length - 1];
  if (items.length && at !== edge && at && items.includes(at)) return false;
  if (!trigger?.isConnected) return false;
  let to: HTMLElement = trigger;
  if (!event.shiftKey) {
    const scope = trigger.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') || trigger.ownerDocument.body;
    const all = oporFocusables(scope).filter((el) => !layer.contains(el));
    to =
      all.find((el) => el !== trigger && !trigger.contains(el) && !!(trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) ||
      (scope !== trigger.ownerDocument.body ? all[0] : undefined) ||
      trigger;
  }
  event.preventDefault();
  oporFocus(to);
  return true;
}

/**
 * Arrow-key movement in a list (menus, tabs, option groups): the index to move to, or null for another key or an
 * empty list.
 */
export function oporNextIndex(key: string, i: number, n: number, orientation: 'vertical' | 'horizontal' | 'both' = 'vertical', rtl = false): number | null {
  if (n <= 0) return null;
  const left = rtl ? 'ArrowRight' : 'ArrowLeft';
  const right = rtl ? 'ArrowLeft' : 'ArrowRight';
  const prev = orientation === 'both' ? ['ArrowUp', left] : [orientation === 'vertical' ? 'ArrowUp' : left];
  const next = orientation === 'both' ? ['ArrowDown', right] : [orientation === 'vertical' ? 'ArrowDown' : right];
  if (next.includes(key)) return (i + 1) % n;
  if (prev.includes(key)) return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}
