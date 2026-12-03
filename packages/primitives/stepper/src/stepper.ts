import { Directive, ElementRef, afterNextRender, computed, inject, input, numberAttribute, output } from '@angular/core';
import { oporDevWarn, oporLandmark, oporOptionalNumber } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_STEPPER_MESSAGES } from './messages';

/**
 * Headless stepper (the steps of a wizard): no template, no styles. Put it on a `<nav>` (or any element: it then
 * takes `role="navigation"`) around an ordered list of `button[oporStepPrimitive]`.
 *
 * - `current`: the index of the step on screen. Its button carries `aria-current="step"`; clicking it does nothing.
 * - `reached`: the last step the person can go to; later steps are disabled. Without it every step can be clicked and
 *   the steps before `current` are done.
 * - `(stepChange)` gives the index of the step picked (never the current one): set `current` from it, the page decides
 *   whether to move.
 * - Named by `label`, else "Steps" (`OporI18n`). An `aria-labelledby` on the host (a visible title) wins over it.
 *
 * `messages()` and `langAttribute()` give the hidden ", done" text that a done step reads after its name.
 *
 * ```html
 * <nav oporStepperPrimitive [current]="step()" (stepChange)="step.set($event)">
 *   <ol>@for (s of steps; track $index) {<li><button oporStepPrimitive [index]="$index">{{ s }}</button></li>}</ol>
 * </nav>
 * ```
 */
@Directive({
  selector: '[oporStepperPrimitive]',
  exportAs: 'oporStepperPrimitive',
  host: {
    '[attr.role]': 'landmark.role',
    '[attr.aria-label]': 'landmark.label()',
  },
})
export class OporStepperPrimitive {
  readonly current = input(0, { transform: numberAttribute });
  readonly reached = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  /** Names the navigation. Default: "Steps", in the language of OporI18n. */
  readonly label = input<string | undefined>(undefined);
  /** The index of the step picked (never the current one). */
  readonly stepChange = output<number>();

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The stepper's own strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_STEPPER_MESSAGES]);
  protected readonly landmark = oporLandmark(this.label, () => this.messages().label);
  /** `lang` for the hidden text, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;

  isCurrent(index: number): boolean {
    return index === this.current();
  }

  /** Done: before the current step, or (with `reached`) any step up to it other than the current one. */
  isDone(index: number): boolean {
    const reached = this.reached();
    return reached === undefined ? index < this.current() : index !== this.current() && index <= reached;
  }

  /** Not reachable yet: after `reached`. */
  isUnreachable(index: number): boolean {
    const reached = this.reached();
    return reached !== undefined && index > reached;
  }

  /** Picks a step as the person would: emits `stepChange` unless it is the current one or not reachable. */
  pick(index: number): void {
    if (!this.isCurrent(index) && !this.isUnreachable(index)) this.stepChange.emit(index);
  }
}

/**
 * One step of an `OporStepperPrimitive`, on a native `<button>` (`type="button"`).
 *
 * `index` is its position. The current step gets `aria-current="step"`; a step after `reached` is natively disabled.
 * `data-current`, `data-done` and `data-disabled` carry the state for styles and test harnesses.
 */
@Directive({
  selector: 'button[oporStepPrimitive]',
  exportAs: 'oporStepPrimitive',
  host: {
    type: 'button',
    '[attr.aria-current]': 'isCurrent() ? "step" : null',
    '[attr.disabled]': 'isDisabled() ? "" : null',
    '[attr.data-current]': 'isCurrent() ? "" : null',
    '[attr.data-done]': 'isDone() ? "" : null',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(click)': 'stepper?.pick(index())',
  },
})
export class OporStepPrimitive {
  readonly index = input.required({ transform: numberAttribute });

  /** The stepper it belongs to. */
  readonly stepper = inject(OporStepperPrimitive, { optional: true });

  readonly isCurrent = computed(() => !!this.stepper?.isCurrent(this.index()));
  readonly isDone = computed(() => !!this.stepper?.isDone(this.index()));
  readonly isDisabled = computed(() => !!this.stepper?.isUnreachable(this.index()));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (!this.stepper) oporDevWarn('A step (oporStepPrimitive) must be inside an oporStepperPrimitive.', host);
    });
  }
}
