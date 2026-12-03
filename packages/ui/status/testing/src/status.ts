import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporStatusDotSize, OporStatusTone } from '@opor/ui/status';

export interface OporStatusHarnessFilters extends BaseHarnessFilters {
  /** The state written in text, as a string or a pattern. */
  text?: string | RegExp;
  tone?: OporStatusTone;
}

export interface OporStatusDotHarnessFilters extends BaseHarnessFilters {
  tone?: OporStatusTone;
  /** The dot's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-status-dot`. */
export class OporStatusDotHarness extends ComponentHarness {
  static hostSelector = 'opor-status-dot';

  static with(options: OporStatusDotHarnessFilters = {}): HarnessPredicate<OporStatusDotHarness> {
    return new HarnessPredicate(OporStatusDotHarness, options)
      .addOption('tone', options.tone, async (harness, tone) => (await harness.getTone()) === tone)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  async getTone(): Promise<OporStatusTone> {
    return (await (await this.host()).getAttribute('data-tone')) as OporStatusTone;
  }

  async getSize(): Promise<OporStatusDotSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporStatusDotSize;
  }

  async isPulsing(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-pulsing')) !== null;
  }

  /** Its accessible name (`label`), or null when it is decoration. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** Hidden from screen readers: a text next to it says the state. */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }
}

/** Test harness for `opor-status`. */
export class OporStatusHarness extends ComponentHarness {
  static hostSelector = 'opor-status';

  private readonly dot = this.locatorFor(OporStatusDotHarness);

  static with(options: OporStatusHarnessFilters = {}): HarnessPredicate<OporStatusHarness> {
    return new HarnessPredicate(OporStatusHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('tone', options.tone, async (harness, tone) => (await harness.getTone()) === tone);
  }

  /** The state in words: the default slot. */
  async getText(): Promise<string> {
    return (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' });
  }

  async getTone(): Promise<OporStatusTone> {
    return (await (await this.host()).getAttribute('data-tone')) as OporStatusTone;
  }

  /** The dot in front of the text. */
  async getDot(): Promise<OporStatusDotHarness> {
    return this.dot();
  }
}
