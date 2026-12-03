import { type OutputEmitterRef, type Signal, linkedSignal } from '@angular/core';

/** A two-way value: what the component shows, and how the person changes it. */
export interface OporTwoWay<T> {
  /** The value shown: the input's, until the person changes it. */
  readonly value: Signal<T>;
  /** Sets it as the person did: updates `value` and emits, only when it changes. Returns whether it changed. */
  set(value: T): boolean;
  /** Sets it without emitting: a value written by a form (`writeValue`). */
  write(value: T): void;
}

/**
 * The two-way pattern of every component (`[(isOpen)]`, `[(value)]`, `[(activeTab)]`): an `input()`, an `output()`
 * named `<input>Change` and a `linkedSignal` that follows the input until the person changes it. Writing the input
 * never emits; only `set` does (the person, or the component on their behalf: Escape, a click outside), and only when
 * the value changes by `equal` (arrays: compare them item by item with `oporSame`). A form writes with `write`, which
 * never emits.
 *
 * ```ts
 * readonly isOpen = input(false, { transform: booleanAttribute });
 * readonly isOpenChange = output<boolean>();
 * protected readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
 * ```
 */
export function oporTwoWay<T>(source: Signal<T>, change: OutputEmitterRef<T>, equal: (a: T, b: T) => boolean = Object.is): OporTwoWay<T> {
  const value = linkedSignal(() => source());
  return {
    value: value.asReadonly(),
    set(next: T): boolean {
      if (equal(value(), next)) return false;
      value.set(next);
      change.emit(next);
      return true;
    },
    write(next: T): void {
      value.set(next);
    },
  };
}
