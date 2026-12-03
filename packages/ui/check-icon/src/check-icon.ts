import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import { oporWarnUnknownTone } from '@opor/primitives/core';
import { OporIcon } from '@opor/ui/internal';

const STATES: readonly OporCheckState[] = ['ok', 'fail', 'run', 'pending'];

/** The result of one check: passed, failed, running or not run yet. */
export type OporCheckState = 'ok' | 'fail' | 'run' | 'pending';

/**
 * CheckIcon: the result of one check as an icon: `ok` a check, `fail` an X, `run` a spinner and `pending` an empty
 * ring. The shape changes with the state, not only the colour.
 *
 * - Decorative by default (hidden from screen readers): say the result in words next to it (a row's text).
 * - `label` ("Passed") makes it an image with that name, for an icon that stands alone.
 *
 * ```html
 * <opor-check-icon state="ok" label="Passed" />
 * ```
 */
@Component({
  selector: 'opor-check-icon',
  exportAs: 'oporCheckIcon',
  imports: [OporIcon],
  template: `
    @switch (shownState()) {
      @case ('ok') {
        <svg opor-icon name="check" stroke-width="2.5"></svg>
      }
      @case ('fail') {
        <svg opor-icon name="x" stroke-width="2.5"></svg>
      }
      @case ('run') {
        <svg opor-icon name="loader" class="spinner"></svg>
      }
      @default {
        <span class="ring"></span>
      }
    }
  `,
  styleUrl: './check-icon.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-check-icon',
    '[attr.data-state]': 'shownState()',
    '[attr.role]': 'name() ? "img" : null',
    '[attr.aria-label]': 'name()',
    '[attr.aria-hidden]': 'name() ? null : "true"',
  },
})
export class OporCheckIcon {
  readonly state = input<OporCheckState>('pending');
  /** Names the icon ("Passed") and makes it an image; without it the icon is decorative. */
  readonly label = input<string | null | undefined>(undefined);

  protected readonly name = computed(() => this.label()?.trim() || null);
  /** An unknown state draws as pending (and warns in development). */
  protected readonly shownState = computed<OporCheckState>(() => {
    const state = this.state();
    return STATES.includes(state) ? state : 'pending';
  });

  constructor() {
    oporWarnUnknownTone('A CheckIcon', this.state, STATES, 'state');
  }
}
