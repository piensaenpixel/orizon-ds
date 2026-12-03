import { AriaDescriber, FocusMonitor } from '@angular/cdk/a11y';
import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  type Signal,
  afterNextRender,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
} from '@angular/core';
import { oporDevWarn } from '@opor/primitives/core';

/** `description`: says more than the control's name (read as its description). `label`: repeats the name (visual only). */
export type OporTooltipVariant = 'description' | 'label';

/** What a tooltip needs to know, read live. */
export interface OporTooltipTriggerConfig {
  /** The text. Empty, null or undefined: no tooltip (nothing shows, nothing is described). */
  content: () => string | null | undefined;
  variant: () => OporTooltipVariant;
  /** Hover delay in ms (keyboard focus shows it at once). */
  delay: () => number;
  /** The tip on screen, when something renders it: the pointer may move onto it, and a press on it does not close it. */
  panel?: () => HTMLElement | null;
}

/** The state of one tooltip trigger: what a renderer (the `[oporTooltip]` directive of @opor/ui) draws. */
export interface OporTooltipTrigger {
  /** It should be on screen. */
  readonly isShown: Signal<boolean>;
  /** It opened while another tooltip was showing, or just after: show it at once, without the entrance. */
  readonly isInstant: Signal<boolean>;
  /** It closed at once (another tooltip took its place, its text went away): skip the exit. Read when `isShown` turns false. */
  readonly isClosedAtOnce: Signal<boolean>;
  /** The host wraps a disabled control that cannot take focus (`data-opor-tooltip-wrapper` on the host). */
  readonly wrapsDisabled: Signal<boolean>;
  /** Shows it: after the delay, or `now`. */
  show(now?: boolean): void;
  /** Hides it; `atOnce` skips the exit. */
  hide(atOnce?: boolean): void;
  /** The pointer is on the tip: stay. */
  keep(): void;
  /** The pointer left the trigger or the tip: hide after a short grace, so it can cross the gap. */
  hideSoon(): void;
}

/** The hover delay of every tooltip of the library, in ms (keyboard focus shows it at once). */
export const OPOR_TOOLTIP_DELAY_MS = 400;

const GRACE_MS = 100;
// Within this window after a tooltip hides, the next one shows at once and without animation (moving along a toolbar)
const WARM_MS = 300;
// A trigger that does something when tapped: a tap uses it, it does not open the tooltip
const CONTROL =
  'button, a[href], input, select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"], [role="radio"]';
// What takes focus by itself
const FOCUSABLE = 'button, a[href], input, select, textarea, summary, iframe, [contenteditable=""], [contenteditable="true"], [tabindex]';
// A control that is switched off and takes no focus (a disabled link is aria-disabled and out of the tab order), so its
// tooltip goes on a wrapper. A control that is only aria-disabled keeps focus: put the tooltip on it.
const DISABLED_CONTROL = 'button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"][tabindex="-1"]';

let wrapperCount = 0;
let lastHide = 0;
// The tooltip on screen (how to hide it at once): a new one replaces it, so two never show together
let activeHide: (() => void) | null = null;
const warm = () => !!activeHide || Date.now() - lastHide < WARM_MS;

/**
 * Wires the behaviour of a tooltip to `host`, without drawing anything: hover (after `delay`), keyboard focus (at
 * once), a tap on a trigger that is not a control, Escape, a press elsewhere, blur and the pointer leaving. A
 * `description` is linked with aria-describedby (CDK AriaDescriber); a `label` is visual only.
 *
 * A disabled control of the library explains itself with `isDisabledInteractive`: it stays focusable, so the tooltip
 * goes on the control. Only a third-party or native control that is really `disabled` takes no focus, so its tooltip
 * goes on a wrapper: `<span oporTooltip="Coming soon"><button disabled>Export</button></span>`. While the wrapper holds
 * a disabled control (native `disabled`, or `aria-disabled="true"` out of the tab order) it joins the tab order
 * (tabindex="0", unless it has its own) as a `role="group"` named by that control (`aria-labelledby`), and the control
 * is described too, so screen readers read "Export, Coming soon". When the control is enabled again while the wrapper
 * has focus, focus moves to the control before the wrapper leaves the tab order.
 *
 * Escape hides the tip; it is consumed (so a dialog around it stays open) only when focus is on or inside the trigger.
 * A trigger that opens something (`aria-expanded="true"`) hides its tip at once and shows none while it is expanded.
 *
 * Call it in an injection context. Used by OporTooltipPrimitive and by the `[oporTooltip]` directive of @opor/ui.
 */
export function oporTooltipTrigger(host: HTMLElement, config: OporTooltipTriggerConfig): OporTooltipTrigger {
  const describer = inject(AriaDescriber);
  const focus = inject(FocusMonitor);
  const doc = inject(DOCUMENT);
  const browser = isPlatformBrowser(inject(PLATFORM_ID));

  const isOpen = signal(false);
  const isInstant = signal(false);
  const isClosedAtOnce = signal(false);
  const wrapsDisabled = signal(false);
  const disabledControls = signal<readonly HTMLElement[]>([]);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const expanded = signal(host.getAttribute('aria-expanded') === 'true');
  const off = () => !config.content() || untracked(expanded);

  const hide = (atOnce = false) => {
    clearTimeout(timer);
    if (!untracked(isOpen)) return;
    lastHide = Date.now();
    if (activeHide === hideAtOnce) activeHide = null;
    isClosedAtOnce.set(atOnce);
    isOpen.set(false);
  };
  const hideAtOnce = () => hide(true);
  const keep = () => clearTimeout(timer);
  const hideSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => hide(), GRACE_MS);
  };
  const open = () => {
    if (off() || untracked(isOpen)) return;
    isInstant.set(warm());
    if (activeHide && activeHide !== hideAtOnce) activeHide();
    activeHide = hideAtOnce;
    isClosedAtOnce.set(false);
    isOpen.set(true);
  };
  const show = (now = false) => {
    if (off()) return;
    clearTimeout(timer);
    if (now || !config.delay() || warm()) open();
    else timer = setTimeout(open, config.delay());
  };

  // A wrapper around a disabled control: in the tab order while the control is off, and the control is described too
  const isWrapper = !host.matches(FOCUSABLE);
  const ownTabindex = host.hasAttribute('tabindex');
  const ownRole = host.hasAttribute('role');
  let addedTabindex = false;
  let wrapped: readonly HTMLElement[] = [];
  const scan = () => {
    const controls = isWrapper ? Array.from(host.querySelectorAll<HTMLElement>(DISABLED_CONTROL)) : [];
    const wraps = controls.length > 0;
    const before = wrapped;
    wrapped = controls;
    disabledControls.set(controls);
    wrapsDisabled.set(wraps);
    host.toggleAttribute('data-opor-tooltip-wrapper', wraps);
    if (wraps) {
      controls.forEach((c) => (c.id ||= `opor-tooltip-control-${wrapperCount++}`));
      if (!ownRole) host.setAttribute('role', 'group');
      host.setAttribute('aria-labelledby', controls.map((c) => c.id).join(' '));
    } else if (before.length) {
      if (!ownRole) host.removeAttribute('role');
      host.removeAttribute('aria-labelledby');
    }
    if (ownTabindex) return;
    if (wraps && !addedTabindex) {
      host.setAttribute('tabindex', '0');
      addedTabindex = true;
    } else if (!wraps && addedTabindex) {
      // The control came back while the wrapper had focus: hand focus to it before the wrapper leaves the tab order
      if (doc.activeElement === host) before.find((c) => c.isConnected)?.focus({ preventScroll: true });
      host.removeAttribute('tabindex');
      addedTabindex = false;
    }
  };
  let observer: MutationObserver | null = null;
  let expandedObserver: MutationObserver | null = null;
  if (browser) {
    afterNextRender(() => {
      scan();
      if (typeof MutationObserver !== 'undefined') {
        if (isWrapper) {
          observer = new MutationObserver(() => scan());
          observer.observe(host, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
        }
        // It opened a menu or a list: the tip would cover it
        expandedObserver = new MutationObserver(() => {
          expanded.set(host.getAttribute('aria-expanded') === 'true');
          if (untracked(expanded)) hide(true);
        });
        expandedObserver.observe(host, { attributes: true, attributeFilter: ['aria-expanded'] });
      }
      // A label repeats a name the control already has; a description would be lost
      if (host.matches(DISABLED_CONTROL) && config.content() && config.variant() === 'description') {
        oporDevWarn('A disabled control takes no focus, so keyboard users never see its tooltip: use isDisabledInteractive on an opor control, or put the tooltip on a wrapper, <span oporTooltip="…"><button disabled>…</button></span>.', host);
      }
    });
  }

  // Screen readers: a description is linked with aria-describedby to a hidden element (CDK AriaDescriber)
  effect((onCleanup) => {
    const text = config.content();
    if (config.variant() !== 'description' || !text) return;
    const targets = [host, ...disabledControls()];
    targets.forEach((t) => describer.describe(t, text, 'tooltip'));
    onCleanup(() => targets.forEach((t) => describer.removeDescription(t, text, 'tooltip')));
  });

  // No text: nothing to show
  effect(() => {
    if (off()) untracked(() => hide(true));
  });

  // While it is open: Escape closes it, and a press anywhere else closes it (it may have opened with a tap). Escape is
  // caught on the way down and consumed only when focus is on or inside the trigger, so a dialog around it does not
  // close with the same press; with focus elsewhere it hides the tip and goes on to whoever listens
  effect((onCleanup) => {
    if (!isOpen()) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (host.contains(doc.activeElement)) {
        e.preventDefault();
        e.stopPropagation();
      }
      hide();
    };
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!host.contains(target) && !config.panel?.()?.contains(target)) hide();
    };
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('pointerdown', onOutside, true);
    onCleanup(() => {
      doc.removeEventListener('keydown', onKey, true);
      doc.removeEventListener('pointerdown', onOutside, true);
    });
  });

  const onEnter = () => show();
  const onLeave = () => hideSoon();
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !host.matches(CONTROL)) {
      if (untracked(isOpen)) hide();
      else show(true);
    } else {
      hide();
    }
  };
  // host: {} cannot carry these: the trigger is any element, and IconButton and NavItem wire it from their constructor
  host.addEventListener('mouseenter', onEnter);
  host.addEventListener('mouseleave', onLeave);
  host.addEventListener('pointerdown', onPointerDown);
  // Keyboard focus (and focus moved by the app after a keyboard action) shows it at once; a click does not
  const focusSub = focus.monitor(host).subscribe((origin) => {
    if (origin === 'keyboard' || origin === 'program') show(true);
    else if (origin === null) hide();
  });

  inject(DestroyRef).onDestroy(() => {
    clearTimeout(timer);
    observer?.disconnect();
    expandedObserver?.disconnect();
    host.removeEventListener('mouseenter', onEnter);
    host.removeEventListener('mouseleave', onLeave);
    host.removeEventListener('pointerdown', onPointerDown);
    focusSub.unsubscribe();
    focus.stopMonitoring(host);
    if (activeHide === hideAtOnce) activeHide = null;
  });

  return {
    isShown: isOpen.asReadonly(),
    isInstant: isInstant.asReadonly(),
    isClosedAtOnce: isClosedAtOnce.asReadonly(),
    wrapsDisabled: wrapsDisabled.asReadonly(),
    show,
    hide,
    keep,
    hideSoon,
  };
}

/**
 * Headless tooltip trigger: the behaviour of `oporTooltipTrigger` on any element, with its state on the host
 * (`data-tooltip-open`) and in `trigger`. It draws nothing: render the tip yourself from `trigger.isShown()`, or use the
 * `[oporTooltip]` directive of @opor/ui, which does.
 *
 * ```html
 * <button oporTooltipPrimitive="Runs every night at 06:00" #tip="oporTooltipPrimitive">Schedule</button>
 * @if (tip.trigger.isShown()) { … }
 * ```
 */
@Directive({
  selector: '[oporTooltipPrimitive]',
  exportAs: 'oporTooltipPrimitive',
  host: { '[attr.data-tooltip-open]': 'trigger.isShown() ? "" : null' },
})
export class OporTooltipPrimitive {
  /** The text. Empty: no tooltip. */
  readonly oporTooltipPrimitive = input<string | null | undefined>(undefined);
  readonly oporTooltipVariant = input<OporTooltipVariant>('description');
  /** Hover delay in ms (`OPOR_TOOLTIP_DELAY_MS`, 400). Keyboard focus shows it at once. */
  readonly oporTooltipDelay = input(OPOR_TOOLTIP_DELAY_MS, { transform: numberAttribute });

  readonly trigger = oporTooltipTrigger(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, {
    content: this.oporTooltipPrimitive,
    variant: this.oporTooltipVariant,
    delay: this.oporTooltipDelay,
  });
}
