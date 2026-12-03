import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  type Signal,
  type TemplateRef,
  type WritableSignal,
  afterNextRender,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { oporFocus } from './focus';
import { oporOwnInModal } from './modal-owns';
import { type OporLayer, type OporLayerConfig, oporLayer } from './layer';
import type { OporOverlayOrigin } from './overlay';

/**
 * What a control that opens a layer needs to describe it: whether it is open and the id of what it opens (for
 * `aria-expanded` and `aria-controls`). Menu, Popover, CommandPalette and the dialogs implement it, so a trigger in
 * another package (SearchTrigger opening the CommandPalette) points at it without importing it.
 */
export interface OporOpenState {
  /** Whether it is on screen. */
  readonly isShown: Signal<boolean>;
  /** The id of the layer (or dialog) while it is open. */
  readonly panelId: string;
}

/** What a trigger directive needs from the layer it opens. */
export interface OporTriggerTarget extends OporOpenState {
  readonly trigger: WritableSignal<HTMLElement | null>;
  /** Opens it as the person did (emits `isOpenChange`). */
  show(): void;
  /** Closes it as the person did; `restoreFocus` puts focus back on the trigger. */
  close(restoreFocus?: boolean): void;
}

export interface OporAnchoredConfig extends OporLayerConfig {
  /** The open state (the `value` of `oporTwoWay(isOpen, isOpenChange)`). */
  open: Signal<boolean>;
  template: () => TemplateRef<unknown>;
  /** Where it opens from (an element or a point); null: it cannot open. */
  origin: () => OporOverlayOrigin | null;
  /** The element that takes focus once it has rendered. */
  initialFocus: (panel: HTMLElement) => HTMLElement | null | undefined;
  /** Runs right after it attaches (dev warnings). */
  opened?: () => void;
  /**
   * Inside an open `aria-modal` dialog, add the layer's root (by its id) to the dialog's `aria-owns` once it has
   * rendered, and take it out once it has left (`oporOwnInModal`). The root needs an id.
   */
  ownInModal?: boolean;
}

export interface OporAnchored {
  readonly layer: OporLayer;
  /** The button registered by the trigger directive. */
  readonly trigger: WritableSignal<HTMLElement | null>;
  /** The trigger, else what had focus when it opened, while it is in the page. */
  returnTarget(): HTMLElement | null;
  /** Focus goes back to the trigger if it was inside the layer (or fell to the page); `force`: always. */
  giveBack(force: boolean): void;
}

/**
 * Menu and Popover: a non-modal layer anchored to its trigger. It follows `open`, captures what had focus when it
 * opened, moves focus in after render and gives it back on close. Open before it can be (bound open from the start,
 * before the trigger has registered or the template exists), it opens as soon as `origin()` and `template()` are
 * there. Only in the browser. Call it in an injection context. Internal.
 */
export function oporAnchored(config: OporAnchoredConfig): OporAnchored {
  const doc = inject(DOCUMENT);
  const injector = inject(Injector);
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  const layer = oporLayer(config);
  const trigger = signal<HTMLElement | null>(null);
  let opener: HTMLElement | null = null;
  let releaseOwn: () => void = () => undefined;
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  const returnTarget = () => {
    const t = trigger() || opener;
    return t?.isConnected ? t : null;
  };
  const giveBack = (force: boolean) => {
    const el = layer.element();
    const act = doc.activeElement;
    const inside = !act || act === doc.body || !!el?.contains(act);
    if (inside || force) oporFocus(returnTarget());
  };
  const show = () => {
    if (!browser) return;
    const origin = config.origin();
    if (!origin) return;
    const active = doc.activeElement as HTMLElement | null;
    opener = active && active !== doc.body ? active : null;
    layer.attach(origin, config.template());
    config.opened?.();
    afterNextRender(
      () => {
        const el = layer.element();
        if (!el) return;
        if (config.ownInModal && el.id) {
          releaseOwn();
          releaseOwn = oporOwnInModal(layer.anchor() ?? host, el.id);
        }
        if (!el.contains(doc.activeElement)) oporFocus(config.initialFocus(el) ?? el);
      },
      { injector },
    );
  };
  const hide = () => {
    if (!layer.attached()) return;
    giveBack(false);
    layer.detach();
  };
  effect(() => {
    const open = config.open();
    // Tracked, so a layer bound open before its trigger or template exists opens once they do
    const ready = open && !!config.origin() && !!config.template();
    untracked(() => {
      if (!open) hide();
      else if (ready && (!layer.attached() || layer.leaving())) show();
    });
  });
  // The dialog's aria-owns lets go of the layer once it has left
  effect(() => {
    if (layer.attached()) return;
    untracked(() => {
      releaseOwn();
      releaseOwn = () => undefined;
    });
  });
  inject(DestroyRef).onDestroy(() => releaseOwn());
  return { layer, trigger, returnTarget, giveBack };
}

/**
 * The shared behaviour of oporMenuTrigger and oporPopoverTrigger: registers the element as the trigger, toggles on click,
 * and ArrowDown / ArrowUp open it (`arrowUp` decides what ArrowUp focuses). The trigger binds `aria-expanded` to
 * `isShown()`, `aria-controls` to `panelId` while open, and `aria-haspopup`. Call it in an injection context. Internal.
 */
export function oporTrigger(target: () => OporTriggerTarget, arrowUp?: (t: OporTriggerTarget) => void) {
  const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  effect((onCleanup) => {
    const t = target();
    t.trigger.set(el);
    onCleanup(() => {
      if (untracked(t.trigger) === el) t.trigger.set(null);
    });
  });
  return {
    toggle(): void {
      const t = target();
      if (t.isShown()) t.close(true);
      else t.show();
    },
    keydown(event: KeyboardEvent): void {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const t = target();
      event.preventDefault();
      if (!t.isShown()) t.show();
      if (event.key === 'ArrowUp' && arrowUp) afterNextRender(() => arrowUp(t), { injector });
    },
  };
}
