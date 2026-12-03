import { Directionality } from '@angular/cdk/bidi';
import type { FlexibleConnectedPositionStrategy, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  type ComponentRef,
  DestroyRef,
  Directive,
  ElementRef,
  type EnvironmentInjector,
  ViewEncapsulation,
  createComponent,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { OporOverlay, oporExit, type OporSide } from '@opor/primitives/core';
import { OPOR_TOOLTIP_DELAY_MS, oporTooltipTrigger, type OporTooltipTrigger, type OporTooltipTriggerConfig, type OporTooltipVariant } from '@opor/primitives/tooltip';

/** The side of the trigger the tip sits on, as drawn (start and end resolved for the reading direction). */
export type OporTooltipPhysicalSide = 'top' | 'bottom' | 'left' | 'right';

// Space between the trigger and the tip, in CSS pixels (the CDK takes a number)
const GAP = 6;

/**
 * The tip itself, rendered in a CDK overlay pane. Visual only (aria-hidden): a description reaches screen readers
 * through aria-describedby on the trigger, a label is already the trigger's name. Internal: use `[oporTooltip]`.
 */
@Component({
  selector: 'opor-tooltip-panel',
  template: `{{ text() }}`,
  styleUrl: './tooltip.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-tooltip-panel',
    'aria-hidden': 'true',
    '[attr.data-side]': 'side()',
    '[attr.data-state]': 'state()',
    '(mouseenter)': 'hover.emit(true)',
    '(mouseleave)': 'hover.emit(false)',
  },
})
export class OporTooltipPanel {
  readonly text = input('');
  readonly side = input<OporTooltipPhysicalSide>('top');
  /** Show at once, without the entrance (it follows another tooltip). */
  readonly isInstant = input(false, { transform: booleanAttribute });
  readonly isLeaving = input(false, { transform: booleanAttribute });
  /** The pointer enters (true) or leaves (false) the tip. */
  readonly hover = output<boolean>();

  private readonly entered = signal(false);
  protected readonly state = computed(() => {
    if (this.isLeaving()) return 'leaving';
    if (this.isInstant()) return 'instant';
    return this.entered() ? 'entering' : 'measuring';
  });

  constructor() {
    // Mount hidden and offset, then enter on the next frame (the transition runs from there)
    let frame = 0;
    afterNextRender(() => {
      frame = requestAnimationFrame(() => this.entered.set(true));
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(frame));
  }
}

/**
 * The global rules of a tooltip wrapper (its box, its focus ring, pointer events through the disabled control). An
 * attribute directive has no styles of its own, so a component with no view encapsulation carries them, created once
 * per application: the same way the CDK loads its overlay styles. Internal.
 */
@Component({
  template: '',
  styleUrl: './tooltip-wrapper.scss',
  // The one global stylesheet of the library: it styles a wrapper the app owns, which no encapsulated style can reach
  // eslint-disable-next-line no-restricted-syntax, @angular-eslint/use-component-view-encapsulation
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OporTooltipWrapperStyles {}

const wrapperStyles = new WeakSet<EnvironmentInjector>();
function loadWrapperStyles(): void {
  const app = inject(ApplicationRef);
  const injector = app.injector;
  if (wrapperStyles.has(injector)) return;
  wrapperStyles.add(injector);
  const ref = createComponent(OporTooltipWrapperStyles, { environmentInjector: injector });
  app.onDestroy(() => ref.destroy());
}

/** What a rendered tooltip needs to know, read live. */
export interface OporTooltipConfig extends Omit<OporTooltipTriggerConfig, 'panel'> {
  side: () => OporSide;
}

/**
 * Wires a tooltip to `host` and draws it: the behaviour of `oporTooltipTrigger` (@opor/primitives/tooltip) plus the tip
 * in a CDK overlay, on `side` of the trigger, flipping when there is no room and closing once the trigger scrolls out
 * of view. Call it in an injection context. Used by `[oporTooltip]`, IconButton and NavItem.
 */
export function oporTooltip(host: HTMLElement, config: OporTooltipConfig): OporTooltipTrigger {
  const overlays = inject(OporOverlay);
  const dir = inject(Directionality, { optional: true });
  const exit = oporExit();
  let ref: OverlayRef | null = null;
  let refSide: OporSide | null = null;
  let panel: ComponentRef<OporTooltipPanel> | null = null;

  loadWrapperStyles();
  const trigger = oporTooltipTrigger(host, { ...config, panel: () => panel?.location.nativeElement ?? null });

  const physical = (side: OporSide): OporTooltipPhysicalSide => {
    if (side === 'top' || side === 'bottom') return side;
    const rtl = dir?.value === 'rtl';
    return (side === 'start') !== rtl ? 'left' : 'right';
  };

  const detach = () => {
    exit.cancel();
    if (ref?.hasAttached()) ref.detach();
    panel = null;
  };

  const attach = () => {
    // A new side: a new overlay with the new positions
    if (ref && refSide !== config.side()) {
      ref.dispose();
      ref = null;
    }
    if (!ref) {
      refSide = config.side();
      ref = overlays.anchored(host, { side: refSide, align: 'center', offset: GAP, autoClose: true });
      const strategy = ref.getConfig().positionStrategy as FlexibleConnectedPositionStrategy;
      strategy.positionChanges.subscribe(({ connectionPair: p }) => {
        const side: OporSide =
          p.originY === 'top' && p.overlayY === 'bottom'
            ? 'top'
            : p.originY === 'bottom' && p.overlayY === 'top'
              ? 'bottom'
              : p.originX === 'start' && p.overlayX === 'end'
                ? 'start'
                : 'end';
        panel?.setInput('side', physical(side));
      });
      // Closed by the overlay itself (the trigger scrolled out of view)
      ref.detachments().subscribe(() => {
        panel = null;
        trigger.hide(true);
      });
    }
    panel = ref.attach(new ComponentPortal(OporTooltipPanel));
    panel.setInput('text', config.content() ?? '');
    panel.setInput('side', physical(config.side()));
    panel.setInput('isInstant', untracked(trigger.isInstant));
    panel.instance.hover.subscribe((over) => (over ? trigger.keep() : trigger.hideSoon()));
  };

  effect(() => {
    const open = trigger.isShown();
    untracked(() => {
      if (open) {
        if (!panel) return attach();
        // Still on its way out: stay, with the current text
        exit.cancel();
        panel.setInput('isLeaving', false);
        panel.setInput('text', config.content() ?? '');
        return;
      }
      if (!panel) return;
      if (trigger.isClosedAtOnce()) return detach();
      panel.setInput('isLeaving', true);
      exit.start(detach);
    });
  });

  // Keep the tip in step with its text while it is on screen
  effect(() => {
    const text = config.content();
    untracked(() => {
      if (text) panel?.setInput('text', text);
    });
  });

  inject(DestroyRef).onDestroy(() => ref?.dispose());
  return trigger;
}

/**
 * Tooltip: a short text next to a control, on hover (after `oporTooltipDelay`, 400ms) and on keyboard focus (at once).
 * Put it on the element itself; nothing is added around it.
 *
 * - `oporTooltipVariant="description"` (default): the text says more than the control's name, linked with
 *   aria-describedby. `"label"`: it repeats the name (IconButton does this with its label), visual only.
 * - `oporTooltipSide`: top (default), bottom, start or end; it flips when there is no room.
 * - Escape, a press elsewhere, blur or the pointer leaving closes it; the pointer can move onto the tip. Within 300ms of
 *   another tooltip it shows at once. On a touch screen a tap on a trigger that is not a control opens it.
 * - No text (empty, null): no tooltip. That is how to turn it off.
 * - **On a disabled control** (a "Coming soon" action): give the opor control `isDisabledInteractive`, so it stays
 *   focusable, and put the tooltip on it: `<button opor-button disabled isDisabledInteractive oporTooltip="Coming
 *   soon">Export</button>` (Button, IconButton, NavItem). Only a third-party or native control that is really
 *   `disabled` needs a wrapper: `<span oporTooltip="Coming soon"><button disabled>Export</button></span>`; while it
 *   holds the disabled control, the wrapper is a focusable group named by it, with a focus ring.
 * - A trigger that opens something (`aria-expanded="true"`) shows no tip while it is open. Escape closes the tip; it
 *   only stops there when focus is on the trigger.
 * - Never put the only copy of something in a tooltip on an element that cannot take focus.
 *
 * ```html
 * <button opor-button oporTooltip="Runs every night at 06:00">Schedule</button>
 * ```
 */
@Directive({
  selector: '[oporTooltip]',
  exportAs: 'oporTooltip',
  host: { 'data-opor-tooltip': '', '[attr.data-tooltip-open]': 'trigger.isShown() ? "" : null' },
})
export class OporTooltip {
  /** The text. Empty, null or undefined: no tooltip. */
  readonly oporTooltip = input<string | null | undefined>(undefined);
  readonly oporTooltipVariant = input<OporTooltipVariant>('description');
  readonly oporTooltipSide = input<OporSide>('top');
  /** Hover delay in ms (`OPOR_TOOLTIP_DELAY_MS`). 0 for chart marks. Keyboard focus always shows it at once. */
  readonly oporTooltipDelay = input(OPOR_TOOLTIP_DELAY_MS, { transform: numberAttribute });

  /** Its state: `isShown()`, `wrapsDisabled()`. */
  readonly trigger = oporTooltip(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, {
    content: this.oporTooltip,
    variant: this.oporTooltipVariant,
    side: this.oporTooltipSide,
    delay: this.oporTooltipDelay,
  });
}
