import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporKbdHarnessFilters extends BaseHarnessFilters {
  /** The key's text, as a string or a pattern. */
  text?: string | RegExp;
}

/** Test harness for `opor-kbd`. */
export class OporKbdHarness extends ComponentHarness {
  static hostSelector = 'opor-kbd';

  static with(options: OporKbdHarnessFilters = {}): HarnessPredicate<OporKbdHarness> {
    return new HarnessPredicate(OporKbdHarness, options).addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text));
  }

  /** The key's text. */
  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }
}
