import { DestroyRef, computed, effect, inject, linkedSignal, signal, untracked, type Signal } from '@angular/core';

/** How long an exit plays (ms). Mirrors --opor-motion-duration-exit: change both together. */
export const OPOR_EXIT_MS = 140;
/** --opor-motion-duration-base in ms (a fold, the sheet's way out). */
export const OPOR_BASE_MS = 200;

/** Whether the person asked for reduced motion. Exits then end at once. Internal. */
export function oporReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** The exit of a layer: `leaving` while it plays, then `done`. */
export interface OporExit {
  /** Playing its exit: render the layer with data-opor-leaving and inert. */
  readonly leaving: Signal<boolean>;
  /** Plays the exit for `ms` (unless reduced motion: then at once), then calls `done`. A second call while it plays does nothing. */
  start(done: () => void, ms?: number): void;
  /** Stops a running exit without calling `done` (the layer opens again). */
  cancel(): void;
  /** Ends a running exit now and calls its `done`. */
  flush(): void;
}

/**
 * The one exit state machine of the overlays (Menu, Popover, Select, dialogs, Tooltip, MultiSelect). Call it in an
 * injection context: the timer is cleared on destroy. Internal.
 */
export function oporExit(): OporExit {
  const leaving = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: (() => void) | null = null;
  const end = () => {
    clearTimeout(timer);
    timer = undefined;
    const done = pending;
    pending = null;
    leaving.set(false);
    done?.();
  };
  inject(DestroyRef).onDestroy(() => {
    clearTimeout(timer);
    pending = null;
  });
  return {
    leaving: leaving.asReadonly(),
    start(done, ms = OPOR_EXIT_MS) {
      if (pending) return;
      pending = done;
      if (oporReducedMotion() || ms <= 0) return end();
      leaving.set(true);
      timer = setTimeout(end, ms);
    },
    cancel() {
      clearTimeout(timer);
      timer = undefined;
      pending = null;
      leaving.set(false);
    },
    flush: () => {
      if (pending) end();
    },
  };
}

/**
 * Keeps a closing layer on screen while it plays its exit , on top of oporExit. Render
 * while `mounted`; while `leaving`, give the layer data-opor-leaving and `inert`. Call it in an injection context.
 * Internal.
 */
export function oporPresence(open: () => boolean, ms = OPOR_EXIT_MS): { mounted: Signal<boolean>; leaving: Signal<boolean> } {
  const exit = oporExit();
  // True from the moment it closes until its exit has played; derived at once, so the layer never blinks out
  const lingering = linkedSignal<boolean, boolean>({
    source: open,
    computation: (isOpen, previous) => !isOpen && previous?.source === true && !oporReducedMotion(),
  });
  effect(() => {
    const isOpen = open();
    const linger = lingering();
    untracked(() => {
      if (isOpen) exit.cancel();
      else if (linger) exit.start(() => lingering.set(false), ms);
    });
  });
  const mounted = computed(() => open() || lingering());
  return { mounted, leaving: computed(() => !open() && lingering()) };
}
