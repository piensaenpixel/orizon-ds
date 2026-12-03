import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporBadgeTone } from '@opor/ui/badge';

export interface OporBadgeHarnessFilters extends BaseHarnessFilters {
  /** The badge's text, as a string or a pattern. */
  text?: string | RegExp;
  tone?: OporBadgeTone;
}

/** Test harness for `opor-badge`. */
export class OporBadgeHarness extends ComponentHarness {
  static hostSelector = 'opor-badge';

  private readonly dot = this.locatorForOptional('opor-status-dot');

  static with(options: OporBadgeHarnessFilters = {}): HarnessPredicate<OporBadgeHarness> {
    return new HarnessPredicate(OporBadgeHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('tone', options.tone, async (harness, tone) => (await harness.getTone()) === tone);
  }

  /** The text: the default slot, without the dot and the icon. */
  async getText(): Promise<string> {
    return (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' });
  }

  async getTone(): Promise<OporBadgeTone> {
    return (await (await this.host()).getAttribute('data-tone')) as OporBadgeTone;
  }

  async hasDot(): Promise<boolean> {
    return (await this.dot()) !== null;
  }

  async isMono(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-mono')) !== null;
  }

  async isFloating(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-floating')) !== null;
  }
}
