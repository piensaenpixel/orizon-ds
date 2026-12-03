import { Dialog, type DialogConfig, type DialogRef } from '@angular/cdk/dialog';
import type { PositionStrategy } from '@angular/cdk/overlay';
import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, DestroyRef, Injector, PLATFORM_ID, type TemplateRef, ViewContainerRef, afterNextRender, inject, signal, type Signal } from '@angular/core';
import type { Subscription } from 'rxjs';
import { filter } from 'rxjs';
import { OverlayContainer } from '@angular/cdk/overlay';
import { oporFocus } from './focus';
import { OPOR_EXIT_MS, oporExit } from './motion';

/** The class of the backdrop of every modal surface (Modal, SidePanel, CommandPalette). Style it with `overlay.scrim`. */
export const OPOR_SCRIM_CLASS = 'opor-scrim';
/** The class of the CDK pane of a modal surface. Style it with `overlay.dialog-pane`. */
export const OPOR_DIALOG_PANE_CLASS = 'opor-dialog-pane';
/** Put it on the element that takes focus when nothing inside the dialog asks for it (the title, with tabindex -1). */
export const OPOR_DIALOG_TITLE_ATTRIBUTE = 'data-opor-dialog-title';

export interface OporDialogOptions {
  /**
   * Escape, a click on the backdrop, or the CDK closing the dialog on its own (closeOnNavigation, Dialog.closeAll()).
   * The component closes itself: sets its open state to false and emits `isOpenChange`.
   */
  dismiss: () => void;
}

export interface OporDialogOpenConfig {
  position?: PositionStrategy;
  /** Added to `opor-dialog-pane`. */
  panelClass?: string | string[];
  /** Replaces `opor-scrim` (an anchored palette with a clear backdrop). */
  backdropClass?: string | string[];
  ariaLabelledBy?: string | null;
  ariaLabel?: string | null;
  /** The ids of what describes the dialog (`aria-describedby`). */
  ariaDescribedBy?: string | null;
  /** The id of the dialog element (what a trigger's aria-controls points to). */
  id?: string;
  width?: string;
  height?: string;
  maxWidth?: string;
}

/** A modal surface on CDK Dialog (Modal, SidePanel, CommandPalette). */
export interface OporDialogHandle {
  /** Open, including while it plays its exit. */
  readonly attached: Signal<boolean>;
  /** Playing its exit: render the surface with `data-opor-leaving` and `inert`. */
  readonly leaving: Signal<boolean>;
  open(template: TemplateRef<unknown>, config: OporDialogOpenConfig): void;
  /** Plays the exit (unless reduced motion), gives focus back to what opened it, then closes the CDK dialog. */
  close(exitMs?: number): void;
  /** The dialog element (the CDK container: role="dialog", aria-modal, the focus trap). */
  container(): HTMLElement | null;
  updatePosition(position: PositionStrategy, size?: { width?: string; height?: string; maxWidth?: string }): void;
}

/**
 * A modal surface on CDK Dialog, the base of Modal, SidePanel and CommandPalette:
 *
 * - Focus moves in: `[autofocus]` / `[data-autofocus]`, else the element with `data-opor-dialog-title`, else the
 *   dialog. Tab stays inside (CDK focus trap).
 * - Escape and the backdrop call `dismiss`. Only the top surface hears Escape (CDK dispatches keys to the last
 *   overlay), so a Modal over a SidePanel closes alone.
 * - The page behind does not scroll (CDK block scroll strategy), is hidden from screen readers (CDK sets
 *   `aria-hidden` on the page; the container has `aria-modal`) and is `inert`, so nothing hidden can take focus
 *   (`oporInertBackground`). Live regions that are direct children of `body` (OporAnnouncer, the Toaster) stay out of
 *   both. A layer rendered at the end of the page while it is
 *   open (a Menu, a Select list, the toast region) joins it with `oporOwnInModal`.
 * - Surfaces stack in the order they open: a later one is on top, and closing it gives focus back to the one below.
 * - On close focus waits on the dialog while it plays its exit, then goes back to what had it before, once the CDK has
 *   lifted `aria-hidden` from the page, so it never lands in hidden content. If the CDK closes it on its own, the
 *   state resets and `dismiss` runs, so it can open again.
 *
 * Call it in an injection context. Only in the browser. Internal.
 */
export function oporDialog(options: OporDialogOptions): OporDialogHandle {
  const dialog = inject(Dialog);
  const vcr = inject(ViewContainerRef);
  const doc = inject(DOCUMENT);
  const injector = inject(Injector);
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  let ref: DialogRef<unknown, unknown> | null = null;
  let opener: HTMLElement | null = null;
  let subs: Subscription[] = [];
  const attached = signal(false);
  const exit = oporExit();
  const overlays = inject(OverlayContainer);
  let releaseInert: () => void = () => undefined;

  const restore = () => {
    const to = opener;
    opener = null;
    const act = doc.activeElement;
    // Only when focus is nowhere (body) or still on the closed dialog: never take it from where the person moved it
    if (to?.isConnected && (!act || act === doc.body || !act.isConnected || act.closest('.cdk-overlay-container'))) oporFocus(to);
  };
  const reset = () => {
    exit.cancel();
    // Before focus goes back: what had it is in the page that was inert
    releaseInert();
    releaseInert = () => undefined;
    subs.forEach((s) => s.unsubscribe());
    subs = [];
    ref = null;
    attached.set(false);
  };
  // Our own close: the exit has played; close the CDK dialog, then give focus back
  const finish = () => {
    const r = ref;
    reset();
    r?.close();
    restore();
  };
  const container = () => (ref?.overlayRef.overlayElement.querySelector('.cdk-dialog-container') as HTMLElement | null) ?? null;

  const handle: OporDialogHandle = {
    attached: attached.asReadonly(),
    leaving: exit.leaving,
    open(template, config) {
      if (!browser || (attached() && !exit.leaving())) return;
      if (ref) finish();
      const active = doc.activeElement as HTMLElement | null;
      opener = active && active !== doc.body ? active : null;
      const panelClass = [OPOR_DIALOG_PANE_CLASS, ...(config.panelClass ? ([] as string[]).concat(config.panelClass) : [])];
      const cfg: DialogConfig<unknown, DialogRef<unknown, unknown>> = {
        viewContainerRef: vcr,
        disableClose: true,
        autoFocus: '[autofocus], [data-autofocus]',
        restoreFocus: false,
        hasBackdrop: true,
        backdropClass: config.backdropClass ?? OPOR_SCRIM_CLASS,
        panelClass,
        positionStrategy: config.position,
        ariaLabelledBy: config.ariaLabelledBy ?? null,
        ariaLabel: config.ariaLabel ?? null,
        ariaDescribedBy: config.ariaDescribedBy ?? null,
        role: 'dialog',
        // CDK leaves aria-modal off by default; on, screen readers stay inside, and layers rendered at the end of the
        // page join the dialog with oporOwnInModal
        ariaModal: true,
        id: config.id,
        width: config.width,
        height: config.height,
        maxWidth: config.maxWidth ?? '100vw',
        closeOnNavigation: true,
      };
      ref = dialog.open(template, cfg);
      releaseInert = oporInertBackground(overlays.getContainerElement());
      subs = [
        ref.keydownEvents.pipe(filter((e) => e.key === 'Escape' && !e.defaultPrevented)).subscribe((e) => {
          e.preventDefault();
          options.dismiss();
        }),
        ref.backdropClick.subscribe(() => options.dismiss()),
        // The CDK closed it on its own (navigation, closeAll): reset, give focus back, let the component sync
        ref.closed.subscribe(() => {
          if (!ref) return;
          reset();
          restore();
          options.dismiss();
        }),
      ];
      attached.set(true);
      // CDK focuses nothing when the selector matches nothing: then the title, else the dialog itself takes focus
      const opened = ref;
      afterNextRender(
        () =>
          queueMicrotask(() => {
            const box = container();
            if (ref !== opened || !box || box.contains(doc.activeElement)) return;
            (box.querySelector<HTMLElement>(`[${OPOR_DIALOG_TITLE_ATTRIBUTE}]`) ?? box).focus();
          }),
        { injector },
      );
    },
    close(exitMs = OPOR_EXIT_MS) {
      if (!ref || exit.leaving()) return;
      const box = container();
      // Focus waits on the dialog itself while the surface inside is inert and fading
      if (box && box.contains(doc.activeElement)) box.focus({ preventScroll: true });
      const backdrop = ref.overlayRef.backdropElement;
      backdrop?.setAttribute('data-opor-leaving', '');
      backdrop?.classList.remove('cdk-overlay-backdrop-showing');
      exit.start(finish, exitMs);
    },
    container,
    updatePosition(position, size) {
      if (!ref) return;
      ref.overlayRef.updatePositionStrategy(position);
      if (size) ref.overlayRef.updateSize(size);
      ref.overlayRef.updatePosition();
    },
  };
  inject(DestroyRef).onDestroy(() => {
    const r = ref;
    reset();
    r?.close();
  });
  return handle;
}

/** How many open dialogs made each element inert, so a dialog over a dialog does not lift it too early. */
const inertBy = new WeakMap<Element, number>();

/**
 * Makes the page behind a modal dialog `inert`: the siblings of the CDK overlay container, the ones the CDK hides
 * with `aria-hidden`, except scripts, styles, popovers and live regions (`aria-live`, which the CDK leaves too: the
 * announcer and the Toaster). Counted per element, so it lifts once the last dialog closes. Returns the release.
 * Internal: `oporDialog` calls it.
 */
export function oporInertBackground(container: HTMLElement): () => void {
  const parent = container.parentElement;
  if (!parent) return () => undefined;
  const made: Element[] = [];
  for (const el of Array.from(parent.children)) {
    if (el === container || el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE' || el.hasAttribute('aria-live') || el.hasAttribute('popover')) continue;
    const n = inertBy.get(el) ?? 0;
    if (n === 0 && el.hasAttribute('inert')) continue;
    inertBy.set(el, n + 1);
    el.setAttribute('inert', '');
    made.push(el);
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const el of made) {
      const n = (inertBy.get(el) ?? 1) - 1;
      inertBy.set(el, n);
      if (n <= 0) el.removeAttribute('inert');
    }
  };
}
