import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, booleanAttribute, inject, input, viewChild } from '@angular/core';
import { OporStepListItemPrimitive, OporStepListPrimitive } from '@opor/primitives/step-list';
import { oporTextOf } from '@opor/ui/internal';

/** `compact`: a run inside a card. `divided`: padded rows with lines between them, when the list is the whole card. */
export type OporStepListVariant = 'compact' | 'divided';

/**
 * StepList: the steps of a run or a checklist, with their status (the checks of a source, a load, the steps to get
 * started). A list of `opor-step-list-item`. For the steps of a wizard you move between, use Stepper.
 *
 * - `label` names the list (required, or a static `aria-labelledby`).
 * - Each step says its status in words to screen readers ("Network, done"), and its icon changes shape, not only
 *   colour.
 * - `variant="divided"`: padded rows with lines, when the list is the whole card. `isNumbered` shows the number of a
 *   pending step. `isPendingDimmed` writes the steps not reached yet in grey (still 4.5:1).
 * - `isLive` announces each step that changes status ("Network: done"); leave it off when the page already announces
 *   the outcome.
 *
 * ```html
 * <opor-step-list label="Connection checks" variant="divided">
 *   <opor-step-list-item status="done">Network<span slot="detail">Reached db01:1521</span><span slot="meta">38 ms</span></opor-step-list-item>
 * </opor-step-list>
 * ```
 */
@Component({
  selector: 'opor-step-list',
  exportAs: 'oporStepList',
  hostDirectives: [{ directive: OporStepListPrimitive, inputs: ['label', 'isLive'] }],
  template: `<ng-content />`,
  styleUrl: './step-list.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-step-list',
    '[attr.data-variant]': 'variant()',
  },
})
export class OporStepList {
  readonly variant = input<OporStepListVariant>('compact');
  /** Shows the number of a pending step instead of a dot. */
  readonly isNumbered = input(false, { transform: booleanAttribute });
  /** Writes the steps not reached yet (pending, locked) in grey. */
  readonly isPendingDimmed = input(false, { transform: booleanAttribute });
}

/**
 * One step of an `opor-step-list`.
 *
 * - The default slot is its title; `[slot=detail]` a line or any content under it (a result, a fix to apply);
 *   `[slot=meta]` short mono text at the end (38 ms; a long one wraps, up to 40% of the row); `[slot=action]` a
 *   control at the end (the Button of an onboarding step).
 * - `status`: `pending` (default), `running`, `done`, `warning`, `error`, `skipped` or `locked`. It is said in words
 *   after the title (hidden text), shown with an icon of its own shape, and coloured: green done, amber warning, red
 *   error. `statusLabel` replaces the words.
 */
@Component({
  selector: 'opor-step-list-item',
  exportAs: 'oporStepListItem',
  hostDirectives: [{ directive: OporStepListItemPrimitive, inputs: ['status', 'statusLabel'] }],
  template: `
    <span class="icon" data-opor-own aria-hidden="true">
      @switch (step.status()) {
        @case ('done') {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        }
        @case ('running') {
          <svg class="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
        }
        @case ('error') {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />
          </svg>
        }
        @case ('warning') {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />
          </svg>
        }
        @case ('skipped') {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /></svg>
        }
        @case ('locked') {
          <svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        }
        @default {
          @if (stepList?.isNumbered()) {
            <span class="number">{{ step.index() + 1 }}</span>
          } @else {
            <span class="dot"></span>
          }
        }
      }
    </span>
    <span class="main">
      <span #title class="title"
        ><ng-content /><span class="opor-visually-hidden" [attr.lang]="step.list?.langAttribute()">, {{ step.statusText() }}</span></span
      >
      <span class="detail"><ng-content select="[slot=detail]" /></span>
    </span>
    <span class="meta"><ng-content select="[slot=meta]" /></span>
    <span class="action"><ng-content select="[slot=action]" /></span>
  `,
  styleUrl: './step-list-item.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-step-list-item',
    '[attr.data-variant]': 'stepList?.variant() ?? "compact"',
    '[attr.data-numbered]': 'stepList?.isNumbered() ? "" : null',
    '[attr.data-dimmed]': 'stepList?.isPendingDimmed() ? "" : null',
  },
})
export class OporStepListItem {
  protected readonly step = inject(OporStepListItemPrimitive);
  protected readonly stepList = inject(OporStepList, { optional: true });
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    this.step.useTitle(() => oporTextOf(this.title().nativeElement));
  }
}
