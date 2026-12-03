import { DestroyRef, inject, signal, type Signal } from '@angular/core';
import { oporReducedMotion } from './motion';

/** A phone: SidePanel and the settings Modal become bottom sheets at this width or less. */
export const OPOR_SHEET_QUERY = '(max-width: 640px)';

/**
 * True while the screen is a phone (640px or less), when SidePanel and the settings Modal are bottom sheets. Follows
 * the width when it crosses that line. Call it in an injection context. Internal.
 */
export function oporIsSheet(): Signal<boolean> {
  const mq = typeof window !== 'undefined' ? window.matchMedia?.(OPOR_SHEET_QUERY) : undefined;
  const is = signal(!!mq?.matches);
  const onChange = () => is.set(!!mq?.matches);
  mq?.addEventListener?.('change', onChange);
  inject(DestroyRef).onDestroy(() => mq?.removeEventListener?.('change', onChange));
  return is.asReadonly();
}

/**
 * Swipe down to close a bottom sheet (the SidePanel drawer and the settings Modal on a phone). The sheet follows the
 * finger and closes past a threshold or on a fast flick; otherwise it springs back.
 * - A drag starts on the element marked data-opor-sheet-handle (always), or in data-opor-sheet-body when it and every scroller
 *   under the finger are at the top. It is claimed only once the finger has moved 6px down and more down than sideways.
 * - Touch, plus a mouse on the handle. A second finger or a cancelled touch springs it back.
 * Moves the sheet with the `translate` property (its entrance animates `transform`) and marks it `data-opor-dragging`
 * while the finger holds it (no transition, no text selection: `overlay.sheet`). Returns the cleanup. Internal.
 */
export function oporSheetDrag(node: HTMLElement, onClose: () => void, isSheet: () => boolean): () => void {
  let s: { x0: number; y0: number; lastY: number; lastT: number; v: number; dragging: boolean; d: number } | null = null;

  const set = (y: number) => (node.style.translate = y ? `0 ${y}px` : '');
  const springBack = () => {
    node.removeAttribute('data-opor-dragging');
    // The sheet's own transition (translate) brings it back; reduced motion snaps
    set(0);
    if (oporReducedMotion()) node.style.translate = '';
  };
  const start = (target: HTMLElement, cx: number, cy: number) => {
    if (!isSheet()) return;
    const handle = target.closest('[data-opor-sheet-handle]');
    const body = target.closest('[data-opor-sheet-body]');
    if (!(handle && node.contains(handle)) && !(body && node.contains(body))) return;
    if (!handle) for (let el: HTMLElement | null = target; el && el !== node; el = el.parentElement) if (el.scrollTop > 0) return;
    s = { x0: cx, y0: cy, lastY: cy, lastT: performance.now(), v: 0, dragging: false, d: 0 };
  };
  const cancel = () => {
    const g = s;
    s = null;
    if (g?.dragging) springBack();
  };
  const move = (cx: number, cy: number, e?: Event) => {
    if (!s) return;
    const dx = cx - s.x0;
    const dy = cy - s.y0;
    if (!s.dragging) {
      if (dy < 0 || (Math.abs(dx) > 6 && Math.abs(dx) >= dy)) {
        s = null;
        return;
      }
      if (dy < 6 || dy <= Math.abs(dx)) return;
      if (e && !e.cancelable) {
        s = null;
        return;
      }
      s.dragging = true;
      s.y0 = cy;
      node.setAttribute('data-opor-dragging', '');
    }
    if (e?.cancelable) e.preventDefault();
    const now = performance.now();
    s.v = (cy - s.lastY) / Math.max(1, now - s.lastT);
    s.lastY = cy;
    s.lastT = now;
    s.d = Math.max(0, cy - s.y0);
    set(s.d);
  };
  const end = () => {
    const g = s;
    s = null;
    if (!g?.dragging) return;
    if (g.d > Math.min(node.offsetHeight * 0.3, 180) || (g.v > 0.5 && g.d > 24)) {
      node.removeAttribute('data-opor-dragging');
      // It leaves downward from where the finger let go
      node.style.translate = '0 100%';
      onClose();
      return;
    }
    springBack();
  };
  const onTouchStart = (e: TouchEvent) => (e.touches.length === 1 ? start(e.target as HTMLElement, e.touches[0].clientX, e.touches[0].clientY) : cancel());
  const onTouchMove = (e: TouchEvent) => (e.touches.length === 1 ? move(e.touches[0].clientX, e.touches[0].clientY, e) : cancel());
  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length === 0) end();
  };
  const stopMouse = () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
  };
  const onPointerMove = (e: PointerEvent) => move(e.clientX, e.clientY, e);
  const onPointerUp = () => {
    stopMouse();
    end();
  };
  const onPointerCancel = () => {
    stopMouse();
    cancel();
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !(e.target as HTMLElement).closest('[data-opor-sheet-handle]')) return;
    start(e.target as HTMLElement, e.clientX, e.clientY);
    if (!s) return;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  };
  node.addEventListener('touchstart', onTouchStart, { passive: true });
  node.addEventListener('touchmove', onTouchMove, { passive: false });
  node.addEventListener('touchend', onTouchEnd);
  node.addEventListener('touchcancel', cancel);
  node.addEventListener('pointerdown', onPointerDown);
  return () => {
    node.removeEventListener('touchstart', onTouchStart);
    node.removeEventListener('touchmove', onTouchMove);
    node.removeEventListener('touchend', onTouchEnd);
    node.removeEventListener('touchcancel', cancel);
    node.removeEventListener('pointerdown', onPointerDown);
    stopMouse();
    node.removeAttribute('data-opor-dragging');
  };
}
