import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporTextLinkSize, OporTextLinkVariant } from '@opor/ui/text-link';

export interface OporTextLinkHarnessFilters extends BaseHarnessFilters {
  /** The link's visible text, as a string or a pattern. */
  text?: string | RegExp;
}

/** Test harness for `button[opor-text-link]` and `a[opor-text-link]`. */
export class OporTextLinkHarness extends ComponentHarness {
  static hostSelector = '[opor-text-link]';

  private readonly textEl = this.locatorFor('.text');

  static with(options: OporTextLinkHarnessFilters = {}): HarnessPredicate<OporTextLinkHarness> {
    return new HarnessPredicate(OporTextLinkHarness, options).addOption('text', options.text, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** The visible text, without the icons and the hidden "opens in a new tab". */
  async getText(): Promise<string> {
    return (await (await this.textEl()).text()).trim();
  }

  async getVariant(): Promise<OporTextLinkVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporTextLinkVariant;
  }

  async getSize(): Promise<OporTextLinkSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporTextLinkSize;
  }

  /** It is an `<a>` (else a `<button>`). */
  async isLink(): Promise<boolean> {
    return (await (await this.host()).getProperty<string>('localName')) === 'a';
  }

  /** It opens in a new tab. */
  async isExternal(): Promise<boolean> {
    return (await (await this.host()).getAttribute('target')) === '_blank';
  }

  /** The `href` of a link, or null on a button. */
  async getHref(): Promise<string | null> {
    return (await this.host()).getAttribute('href');
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
