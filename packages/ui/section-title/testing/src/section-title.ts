import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporSectionTitleHarnessFilters extends BaseHarnessFilters {
  /** The heading's text, as a string or a pattern. */
  text?: string | RegExp;
}

/** Test harness for `opor-section-title`. */
export class OporSectionTitleHarness extends ComponentHarness {
  static hostSelector = 'opor-section-title';

  private readonly heading = this.locatorFor('.heading');

  static with(options: OporSectionTitleHarnessFilters = {}): HarnessPredicate<OporSectionTitleHarness> {
    return new HarnessPredicate(OporSectionTitleHarness, options).addOption('text', options.text, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  /** The heading's text, without the actions. */
  async getText(): Promise<string> {
    return (await (await this.heading()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  /** The heading level, 2 to 6. */
  async getLevel(): Promise<number> {
    return Number(await (await this.heading()).getAttribute('aria-level'));
  }
}
