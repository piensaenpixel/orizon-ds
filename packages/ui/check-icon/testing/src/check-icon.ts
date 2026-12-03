import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporCheckState } from '@opor/ui/check-icon';

export interface OporCheckIconHarnessFilters extends BaseHarnessFilters {
  /** The state drawn. */
  state?: OporCheckState;
  /** The accessible name (`label`), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-check-icon`. */
export class OporCheckIconHarness extends ComponentHarness {
  static hostSelector = 'opor-check-icon';

  static with(options: OporCheckIconHarnessFilters = {}): HarnessPredicate<OporCheckIconHarness> {
    return new HarnessPredicate(OporCheckIconHarness, options)
      .addOption('state', options.state, async (harness, state) => (await harness.getState()) === state)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  /** The state drawn (an unknown one draws as `pending`). */
  async getState(): Promise<OporCheckState> {
    return (await (await this.host()).getAttribute('data-state')) as OporCheckState;
  }

  /** The accessible name, or null when the icon is decorative. */
  async getLabel(): Promise<string | null> {
    return (await (await this.host()).getAttribute('aria-label')) || null;
  }

  /** Hidden from screen readers (no `label`). */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }
}
