import { Directive, ElementRef, booleanAttribute, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { oporFocus } from './focus';
import { oporBlockWhileInactive } from './inactive';

/**
 * Shared base of the on/off controls on a native `<button>` (Checkbox, Toggle): `[(isChecked)]`, `disabled`,
 * `isDisabledInteractive`, the naming inputs a Field control takes (`label`, `labelledBy`, `id`, `describedBy`,
 * `isRequired`, `isInvalid`), `focus()`, the ControlValueAccessor that lets reactive and template forms drive them with
 * a boolean, and the capture listener that swallows clicks while inactive (`oporBlockWhileInactive`). Each subclass
 * keeps its role, its host bindings and its `oporFieldControl` (from `@opor/primitives/field`, which core cannot
 * import).
 * Two-way `[(isChecked)]` is an input and an output, not a `model()`: a value written by the form (writeValue) or bound
 * to `isChecked` updates the control without emitting `isCheckedChange`; only the person using the control emits it,
 * also when they change back a value the form wrote.
 */
@Directive()
export abstract class OporCheckedControl implements ControlValueAccessor {
  readonly isChecked = input(false, { transform: booleanAttribute });
  /** Only the person (or `setChecked`) emits it; a value written by the form or bound to `isChecked` does not. */
  readonly isCheckedChange = output<boolean>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** With `disabled`: stays focusable (aria-disabled, in the tab order) and ignores activation ("Coming soon"). */
  readonly isDisabledInteractive = input(false, { transform: booleanAttribute });
  /** Sets aria-required on the control (the form's Validators.requiredTrue does the checking). */
  readonly isRequired = input(false, { transform: booleanAttribute });
  /** Names it when nothing labels it by id (no Field label, no `labelledBy`, no text of its own). */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it, besides the Field's label (the text of a settings row, a table row). */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** Marks it invalid outside a Field (inside one, the Field's error does). */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint. */
  readonly describedBy = input<string | undefined>(undefined);

  /** The state on screen: follows `isChecked`, and changes with the person or the form. */
  protected readonly checkedState = linkedSignal(() => this.isChecked());
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());

  /** On, whoever set it (the person, the form or `isChecked`). */
  readonly isOn = computed(() => this.checkedState());

  protected readonly host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private onChange: (value: boolean) => void = () => undefined;

  constructor() {
    // A disabled-interactive control still receives clicks: swallow them before the consumer's (click), as Button does
    oporBlockWhileInactive(this.host, this.isInactive);
  }

  /** Moves focus to the control (a click on a Field's label). */
  focus(): void {
    oporFocus(this.host);
  }
  protected onTouched: () => void = () => undefined;

  /** Sets the value from the person: updates the state, emits isCheckedChange and tells the form. */
  protected setChecked(value: boolean): void {
    if (this.isInactive()) return;
    if (value === this.checkedState()) return;
    this.checkedState.set(value);
    this.isCheckedChange.emit(value);
    this.onChange(value);
  }

  protected toggle(): void {
    this.setChecked(!this.checkedState());
  }

  writeValue(value: boolean | null): void {
    this.checkedState.set(!!value);
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
