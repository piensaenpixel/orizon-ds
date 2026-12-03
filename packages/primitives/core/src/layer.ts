import type { FlexibleConnectedPositionStrategy, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DestroyRef, ElementRef, type EmbeddedViewRef, type TemplateRef, ViewContainerRef, inject, signal, type Signal } from '@angular/core';
import type { Subscription } from 'rxjs';
import { oporExit } from './motion';
import { OporOverlay, type OporAlign, type OporOverlayOrigin, type OporSide } from './overlay';

export interface OporLayerConfig {
  side: () => OporSide;
  align: () => OporAlign;
  offset: number;
  /** Flip to the other side when there is no room (default true). */
  flip?: () => boolean;
  panelClass?: string;
  /** A press outside the layer and outside its anchor. */
  outside?: (event: MouseEvent) => void;
}

/** A floating layer rendered from a template into a CDK overlay pane. */
export interface OporLayer {
  /** In the page: from attach until its exit has played. */
  readonly attached: Signal<boolean>;
  /** Playing its exit (render it with data-opor-leaving and inert). */
  readonly leaving: Signal<boolean>;
  attach(origin: OporOverlayOrigin, template: TemplateRef<unknown>): void;
  /** Plays the exit (unless reduced motion), then removes the layer. */
  detach(): void;
  /** The layer's root element, while it is attached. */
  element(): HTMLElement | null;
  /** The anchor element (null for a point). */
  anchor(): HTMLElement | null;
  updatePosition(): void;
  /** Moves an open layer to a new anchor or point. */
  move(origin: OporOverlayOrigin): void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

/**
 * Menu, Popover and the Select list: a template rendered into a CDK overlay pane next to an element (or at a point).
 * It follows the anchor on scroll, flips when there is no room, scales in from the anchor (transform-origin toward it)
 * and fades out faster before it leaves. Call it in an injection context. Internal.
 */
export function oporLayer(config: OporLayerConfig): OporLayer {
  const overlays = inject(OporOverlay);
  const vcr = inject(ViewContainerRef);
  let ref: OverlayRef | null = null;
  let view: EmbeddedViewRef<unknown> | null = null;
  let subs: Subscription[] = [];
  let anchorEl: HTMLElement | null = null;
  let point: { x: number; y: number } | null = null;
  const attached = signal(false);
  const exit = oporExit();

  const element = () => (view?.rootNodes.find((n: Node) => n.nodeType === Node.ELEMENT_NODE) as HTMLElement | undefined) ?? null;

  // Scale in from the anchor: the point of the layer's edge nearest to the anchor's centre
  const setOrigin = () => {
    const el = element();
    if (!el) return;
    const r = anchorEl ? anchorEl.getBoundingClientRect() : { left: point?.x ?? 0, top: point?.y ?? 0, width: 0, height: 0 };
    const p = el.getBoundingClientRect();
    const ox = clamp(r.left + r.width / 2 - p.left, 0, p.width);
    const oy = clamp(r.top + r.height / 2 - p.top, 0, p.height);
    el.style.transformOrigin = `${Math.round(ox)}px ${Math.round(oy)}px`;
  };

  const finish = () => {
    exit.cancel();
    subs.forEach((s) => s.unsubscribe());
    subs = [];
    ref?.dispose();
    ref = null;
    view = null;
    attached.set(false);
  };

  const layer: OporLayer = {
    attached: attached.asReadonly(),
    leaving: exit.leaving,
    attach(origin, template) {
      if (attached() && !exit.leaving()) return;
      finish();
      anchorEl = origin instanceof ElementRef ? origin.nativeElement : origin instanceof HTMLElement ? origin : null;
      point = anchorEl ? null : (origin as { x: number; y: number });
      ref = overlays.anchored(origin, {
        side: config.side(),
        align: config.align(),
        offset: config.offset,
        flip: config.flip ? config.flip() : true,
        panelClass: config.panelClass,
      });
      view = ref.attach(new TemplatePortal(template, vcr)) as EmbeddedViewRef<unknown>;
      const strategy = ref.getConfig().positionStrategy as FlexibleConnectedPositionStrategy;
      subs = [
        strategy.positionChanges.subscribe(() => setOrigin()),
        ref.outsidePointerEvents().subscribe((e) => {
          if (anchorEl?.contains(e.target as Node)) return;
          config.outside?.(e);
        }),
      ];
      attached.set(true);
    },
    detach() {
      if (!attached() || exit.leaving()) return;
      exit.start(finish);
    },
    element,
    anchor: () => anchorEl,
    updatePosition: () => ref?.updatePosition(),
    move(origin) {
      if (!ref) return;
      anchorEl = origin instanceof ElementRef ? origin.nativeElement : origin instanceof HTMLElement ? origin : null;
      point = anchorEl ? null : (origin as { x: number; y: number });
      (ref.getConfig().positionStrategy as FlexibleConnectedPositionStrategy).setOrigin(origin);
      ref.updatePosition();
    },
  };
  inject(DestroyRef).onDestroy(finish);
  return layer;
}
