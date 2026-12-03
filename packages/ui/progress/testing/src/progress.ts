import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporProgressSize, OporProgressTone } from '@opor/ui/progress';

export interface OporProgressHarnessFilters extends BaseHarnessFilters {
  /** The accessible name given by `label`, as a string or a pattern. */
  label?: string | RegExp;
}

abstract class OporBarHarness extends ComponentHarness {
  private readonly labelEl = this.locatorForOptional('.label');
  private readonly valueEl = this.locatorForOptional('.value');

  /** The name given by `label` (on screen or as aria-label), or null when nothing names it that way. */
  async getLabel(): Promise<string | null> {
    const host = await this.host();
    const aria = await host.getAttribute('aria-label');
    if (aria) return aria;
    const el = await this.labelEl();
    return el ? (await el.text()).trim() || null : null;
  }

  /** The value, clamped into min and max, or null while indeterminate. */
  async getValue(): Promise<number | null> {
    const now = await (await this.host()).getAttribute('aria-valuenow');
    return now === null ? null : Number(now);
  }

  async getMin(): Promise<number> {
    return Number(await (await this.host()).getAttribute('aria-valuemin'));
  }

  async getMax(): Promise<number> {
    return Number(await (await this.host()).getAttribute('aria-valuemax'));
  }

  /** What is said as the value (aria-valuetext), or null. */
  async getValueText(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-valuetext');
  }

  /** The value written on screen, or an empty string. */
  async getShownValue(): Promise<string> {
    const el = await this.valueEl();
    return el ? (await el.text()).trim() : '';
  }

  async getTone(): Promise<OporProgressTone> {
    return (await (await this.host()).getAttribute('data-tone')) as OporProgressTone;
  }

  async getSize(): Promise<OporProgressSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporProgressSize;
  }

  /** Hidden from screen readers (`isDecorative`). */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }

  /** The number of segments, 0 for one bar. */
  async getSegmentCount(): Promise<number> {
    return (await this.locatorForAll('.segment')()).length;
  }

  /** The segments filled. */
  async getFilledSegmentCount(): Promise<number> {
    return (await this.locatorForAll('.segment[data-on]')()).length;
  }
}

/** Test harness for `opor-progress-bar`. */
export class OporProgressBarHarness extends OporBarHarness {
  static hostSelector = 'opor-progress-bar';

  static with(options: OporProgressHarnessFilters = {}): HarnessPredicate<OporProgressBarHarness> {
    return new HarnessPredicate(OporProgressBarHarness, options).addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  /** No way to tell how far it is (a null value). */
  async isIndeterminate(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-indeterminate')) !== null;
  }
}

/** Test harness for `opor-meter`. */
export class OporMeterHarness extends OporBarHarness {
  static hostSelector = 'opor-meter';

  static with(options: OporProgressHarnessFilters = {}): HarnessPredicate<OporMeterHarness> {
    return new HarnessPredicate(OporMeterHarness, options).addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }
}
