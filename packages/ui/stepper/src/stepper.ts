import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { oporId } from '@opor/primitives/core';
import { OporStepPrimitive, OporStepperPrimitive } from '@opor/primitives/stepper';

/** `horizontal`: a row of pills above the content. `vertical`: a list on the side of a long wizard. */
export type OporStepperOrientation = 'horizontal' | 'vertical';

/**
 * Stepper: the steps of a wizard, as a navigation with an ordered list of buttons.
 *
 * - The current step is filled and carries `aria-current="step"`; clicking it does nothing. Done steps get a green
 *   check and a hidden ", done" (OporI18n). Never a bar on the side.
 * - `reached` is the last step the person can go to (later ones are disabled); without it every step can be clicked.
 * - `(stepChange)` gives the index of the step picked: set `current` from it (the page decides whether to move).
 * - `orientation="vertical"`: the side list of a long wizard, with an optional `heading` over it. The heading also names
 *   the navigation; without it `label` does (default "Steps").
 *
 * ```html
 * <opor-stepper orientation="vertical" heading="Set up Oracle" [steps]="steps" [current]="step()" (stepChange)="step.set($event)" />
 * ```
 */
@Component({
  selector: 'opor-stepper',
  exportAs: 'oporStepper',
  imports: [OporStepPrimitive],
  hostDirectives: [{ directive: OporStepperPrimitive, inputs: ['current', 'reached', 'label'], outputs: ['stepChange'] }],
  template: `
    @if (heading()) {
      <div class="heading" data-opor-own aria-hidden="true" [id]="headingId">{{ heading() }}</div>
    }
    <ol class="list" data-opor-own>
      @for (step of steps(); track $index; let i = $index) {
        <li class="item">
          <button class="step" oporStepPrimitive [index]="i" #s="oporStepPrimitive">
            <span class="marker" aria-hidden="true">
              @if (s.isDone()) {
                <svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="label">{{ step }}</span>
            @if (s.isDone()) {
              <span class="opor-visually-hidden" [attr.lang]="primitive.langAttribute()">{{ primitive.messages().done }}</span>
            }
          </button>
        </li>
      }
    </ol>
  `,
  styleUrl: './stepper.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-stepper',
    '[attr.data-orientation]': 'orientation()',
    // A heading names the navigation: aria-labelledby wins over the primitive's aria-label
    '[attr.aria-labelledby]': 'heading() ? headingId : null',
  },
})
export class OporStepper {
  /** The names of the steps, in order. */
  readonly steps = input.required<readonly string[]>();
  readonly orientation = input<OporStepperOrientation>('horizontal');
  /** A title over the vertical list (hidden in horizontal); it also names the navigation. */
  readonly heading = input<string | undefined>(undefined);

  protected readonly primitive = inject(OporStepperPrimitive);
  protected readonly headingId = oporId('opor-stepper-heading');
}
