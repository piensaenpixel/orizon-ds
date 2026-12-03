import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporCopyInlineSize } from '@opor/ui/copy-inline';

export interface OporCopyInlineHarnessFilters extends BaseHarnessFilters {
  /** The value shown, as a string or a pattern. */
  text?: string | RegExp;
  /** The copy button's name (`label`, default "Copy"), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-copy-inline`. */
export class OporCopyInlineHarness extends ComponentHarness {
  static hostSelector = 'opor-copy-inline';

  private readonly value = this.locatorFor('.value');
  private readonly button = this.locatorFor('button');

  static with(options: OporCopyInlineHarnessFilters = {}): HarnessPredicate<OporCopyInlineHarness> {
    return new HarnessPredicate(OporCopyInlineHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  /** The value shown (and copied). */
  async getText(): Promise<string> {
    return (await this.value()).text();
  }

  /** The copy button's accessible name. */
  async getLabel(): Promise<string | null> {
    return (await (await this.button()).getAttribute('aria-label')) || null;
  }

  /** The ids in the copy button's aria-describedby. */
  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.button()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  /** Clicks the copy button, as a person would. */
  async copy(): Promise<void> {
    return (await this.button()).click();
  }

  /** Shows the check for a moment after a copy that worked. */
  async isCopied(): Promise<boolean> {
    return (await (await this.button()).getAttribute('data-copied')) !== null;
  }

  async getSize(): Promise<OporCopyInlineSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporCopyInlineSize;
  }

  async focus(): Promise<void> {
    return (await this.button()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }
}
