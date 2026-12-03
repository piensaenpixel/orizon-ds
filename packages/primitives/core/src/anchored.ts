import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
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
import { type OporLayer, type OporLayerConfig, oporLayer } from './layer';
import type { OporOverlayOrigin } from './overlay';

/** What a trigger directive needs from the layer it opens. */
export interface OporTriggerTarget {
  readonly open: WritableSignal<boolean>;
  readonly trigger: WritableSignal<HTMLElement | null>;
  readonly panelId: string;
  close(restoreFocus?: boolean): void;
}

export interface OporAnchoredConfig extends OporLayerConfig {
  open: Signal<boolean>;
  template: () => TemplateRef<unknown>;
  /** Where it opens from (an element or a point); null: it cannot open. */
  origin: () => OporOverlayOrigin | null;
  /** The element that takes focus once it has rendered. */
  initialFocus: (panel: HTMLElement) => HTMLElement | null | undefined;
  /** Runs right after it attaches (dev warnings). */
  opened?: () => void;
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
 * opened, moves focus in after render and gives it back on close. Only in the browser. Call it in an injection
 * context. Internal.
 */
export function oporAnchored(config: OporAnchoredConfig): OporAnchored {
  const doc = inject(DOCUMENT);
  const injector = inject(Injector);
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  const layer = oporLayer(config);
  const trigger = signal<HTMLElement | null>(null);
  let opener: HTMLElement | null = null;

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
        if (!el || el.contains(doc.activeElement)) return;
        oporFocus(config.initialFocus(el) ?? el);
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
    untracked(() => (open ? show() : hide()));
  });
  return { layer, trigger, returnTarget, giveBack };
}

/**
 * The shared behaviour of oporMenuTrigger and oporPopoverTrigger: registers the element as the trigger, toggles on click,
 * and ArrowDown / ArrowUp open it (`arrowUp` decides what ArrowUp focuses). Call it in an injection context. Internal.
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
      if (t.open()) t.close(true);
      else t.open.set(true);
    },
    keydown(event: KeyboardEvent): void {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const t = target();
      event.preventDefault();
      if (!t.open()) t.open.set(true);
      if (event.key === 'ArrowUp' && arrowUp) afterNextRender(() => arrowUp(t), { injector });
    },
  };
}
