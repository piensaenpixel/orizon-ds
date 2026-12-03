import { Overlay, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { ElementRef, inject, Injectable } from '@angular/core';

/**
 * The shared overlay layer (Tooltip, Menu, Popover, Toggletip and the Select list): one place that turns
 * `side` + `align` into CDK connected positions.
 * `start` and `end` follow the reading direction (CDK Directionality).
 */
export type OporSide = 'top' | 'bottom' | 'start' | 'end';
export type OporAlign = 'start' | 'center' | 'end';

/** CDK positions for a floating layer on `side` of its trigger, aligned to its `align` edge, with a flip fallback. */
export function oporConnectedPositions(side: OporSide = 'bottom', align: OporAlign = 'start', offset = 4, flip = true): ConnectedPosition[] {
  const all = positions(side, align, offset);
  return flip ? all : all.slice(0, 1);
}

function positions(side: OporSide, align: OporAlign, offset: number): ConnectedPosition[] {
  const cross = (a: OporAlign) => (a === 'center' ? 'center' : a);
  const vertical = (s: 'top' | 'bottom'): ConnectedPosition => ({
    originX: cross(align),
    overlayX: cross(align),
    originY: s === 'bottom' ? 'bottom' : 'top',
    overlayY: s === 'bottom' ? 'top' : 'bottom',
    offsetY: s === 'bottom' ? offset : -offset,
  });
  const horizontal = (s: 'start' | 'end'): ConnectedPosition => ({
    originX: s === 'end' ? 'end' : 'start',
    overlayX: s === 'end' ? 'start' : 'end',
    originY: align === 'center' ? 'center' : align === 'start' ? 'top' : 'bottom',
    overlayY: align === 'center' ? 'center' : align === 'start' ? 'top' : 'bottom',
    offsetX: s === 'end' ? offset : -offset,
  });
  switch (side) {
    case 'top':
      return [vertical('top'), vertical('bottom')];
    case 'start':
      return [horizontal('start'), horizontal('end')];
    case 'end':
      return [horizontal('end'), horizontal('start')];
    default:
      return [vertical('bottom'), vertical('top')];
  }
}

export interface OporAnchoredOverlayOptions {
  side?: OporSide;
  align?: OporAlign;
  offset?: number;
  /** Extra class on the overlay pane (for the enter transition). */
  panelClass?: string | string[];
  /** Close (detach) once the trigger has scrolled out of view, instead of following it. Default: follow it. */
  autoClose?: boolean;
  /** Flip to the other side when there is no room (default). `false` keeps `side` (the Select list picks it itself). */
  flip?: boolean;
}

/** Where a layer is anchored: an element, or a point in window pixels (a menu opened where you clicked). */
export type OporOverlayOrigin = ElementRef<HTMLElement> | HTMLElement | { x: number; y: number };

/** Creates CDK overlays anchored to a trigger, and the stream of the ways to close them (Escape, click outside). */
@Injectable({ providedIn: 'root' })
export class OporOverlay {
  private readonly overlay = inject(Overlay);

  anchored(origin: OporOverlayOrigin, options: OporAnchoredOverlayOptions = {}): OverlayRef {
    const strategy = this.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPositions(oporConnectedPositions(options.side, options.align, options.offset, options.flip !== false))
      .withPush(true)
      .withViewportMargin(8);
    return this.overlay.create({
      positionStrategy: strategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition({ autoClose: !!options.autoClose }),
      panelClass: options.panelClass,
    });
  }
}
