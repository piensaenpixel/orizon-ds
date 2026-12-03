import { Directive, ElementRef, booleanAttribute, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { type OporCompareWith, oporSame } from './coerce';

/**
 * Base of the primitives that hold one value out of several (Select, RadioGroup, OptionGroup): the value, the form
 * control plumbing, touched and the disabled state. How the choices are drawn and moved through (a listbox, native
 * radios, a roving tabindex) stays in each primitive.
 *
 * - Two-way `[(value)]` is an input and an output, not a `model()`: a value written by the form or bound to `value` does
 *   not emit `valueChange`; only `choose` (the person) does, also back to a value the form wrote.
 *   `chosen` is the value on screen, whoever set it.
 * - `compareWith` tells two values apart (object values from an API).
 * - `disabled` or the form's disabled state make it `isInactive`.
 * - Touched once focus leaves the host for somewhere outside it: bind `(focusout)` to `onFocusout($event)`. Moving
 *   between its own parts (radio to radio) is not leaving.
 *
 * The subclass registers itself as `NG_VALUE_ACCESSOR`.
 */
@Directive()
export abstract class OporSingleChoice<T = string> implements ControlValueAccessor {
  readonly value = input<T | null | undefined>(undefined);
  readonly valueChange = output<T>();
  /** How to tell two values apart (object values from an API). */
  readonly compareWith = input<OporCompareWith<T> | null | undefined>(undefined);
  /** Turns off every choice. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The value on screen: follows `value`, and changes with the person or the form. */
  protected readonly current = linkedSignal<T | null | undefined>(() => this.value());
  /** The value on screen, whoever set it (the person, the form or `value`). */
  readonly chosen = this.current.asReadonly();
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: T) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /** Whether `value` is the chosen one. `undefined` never is. */
  isChosen(value: T | undefined): boolean {
    return value !== undefined && oporSame(value, this.current(), this.compareWith());
  }

  /** Chooses `value` as the person would: emits `valueChange` and tells the form. Ignored when inactive. */
  choose(value: T): void {
    if (this.isInactive() || this.isChosen(value)) return;
    this.current.set(value);
    this.valueChange.emit(value);
    this.onChange(value);
  }

  /** Focus left: touched only when it went outside the host (or out of the page). */
  onFocusout(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (!to || !this.hostElement.contains(to)) this.onTouched();
  }

  writeValue(value: T | null | undefined): void {
    this.current.set(value);
  }
  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
