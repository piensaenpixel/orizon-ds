import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporHealthLightSize, OporHealthState } from '@opor/ui/health-light';

export interface OporHealthLightHarnessFilters extends BaseHarnessFilters {
  state?: OporHealthState;
  /** The verdict in words (`getLabel()`), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-health-light`. */
export class OporHealthLightHarness extends ComponentHarness {
  static hostSelector = 'opor-health-light';

  private readonly labelEl = this.locatorForOptional('.label');
  private readonly lit = this.locatorForOptional('.lamp[data-on]');

  static with(options: OporHealthLightHarnessFilters = {}): HarnessPredicate<OporHealthLightHarness> {
    return new HarnessPredicate(OporHealthLightHarness, options)
      .addOption('state', options.state, async (harness, state) => (await harness.getState()) === state)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  async getState(): Promise<OporHealthState> {
    return (await (await this.host()).getAttribute('data-state')) as OporHealthState;
  }

  /** The lamp that is lit (`critical`, `warning`, `ok`), or null when none is (unknown). */
  async getLitLamp(): Promise<Exclude<OporHealthState, 'unknown'> | null> {
    const lamp = await this.lit();
    return lamp ? ((await lamp.getAttribute('data-lamp')) as Exclude<OporHealthState, 'unknown'>) : null;
  }

  /** The verdict in words: the visible label, else the image's name. Empty when it is decorative. */
  async getLabel(): Promise<string | null> {
    const label = await this.labelEl();
    if (label) return (await label.text()).trim() || null;
    return (await (await this.host()).getAttribute('aria-label')) || null;
  }

  /** The verdict is written next to the light. */
  async hasVisibleLabel(): Promise<boolean> {
    return (await this.labelEl()) !== null;
  }

  /** An image named by the verdict (no visible label, not decorative). */
  async isImage(): Promise<boolean> {
    return (await (await this.host()).getAttribute('role')) === 'img';
  }

  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }

  async getSize(): Promise<OporHealthLightSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporHealthLightSize;
  }
}
