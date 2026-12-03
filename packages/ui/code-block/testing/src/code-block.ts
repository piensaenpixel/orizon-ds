import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporCodeBlockHarnessFilters extends BaseHarnessFilters {
  /** The title (heading), as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-code-block`. */
export class OporCodeBlockHarness extends ComponentHarness {
  static hostSelector = 'opor-code-block';

  private readonly titleEl = this.locatorFor('.title');
  private readonly codeEl = this.locatorFor('.code');
  private readonly copyButton = this.locatorFor('.copy');
  private readonly downloadButton = this.locatorForOptional('.download');

  static with(options: OporCodeBlockHarnessFilters = {}): HarnessPredicate<OporCodeBlockHarness> {
    return new HarnessPredicate(OporCodeBlockHarness, options).addOption('title', options.title, (harness, title) =>
      HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  async getTitle(): Promise<string | null> {
    return (await (await this.titleEl()).text()).trim() || null;
  }

  /** The code as text (the colours are spans around the same characters). */
  async getText(): Promise<string> {
    return (await this.codeEl()).text();
  }

  async getLanguage(): Promise<string | null> {
    return (await this.host()).getAttribute('data-language');
  }

  async copy(): Promise<void> {
    await (await this.copyButton()).click();
  }

  /** "Copied" is shown (only after a copy that worked; the library's live region says it). */
  async isCopied(): Promise<boolean> {
    return (await this.copyButton()).hasClass('is-copied');
  }

  /** The heading level of the title, or null when it is plain text. */
  async getLevel(): Promise<number | null> {
    const tag = await (await this.titleEl()).getProperty<string>('tagName');
    const m = /^H([2-6])$/.exec(tag);
    return m ? Number(m[1]) : null;
  }

  async hasDownload(): Promise<boolean> {
    return (await this.downloadButton()) !== null;
  }

  async download(): Promise<void> {
    const button = await this.downloadButton();
    if (!button) throw new Error('This code block has no Download: give it a filename.');
    await button.click();
  }

  /** The code scrolls (maxHeight): it takes a Tab stop and is a region named by the title. */
  async isScrollable(): Promise<boolean> {
    return (await (await this.codeEl()).getAttribute('tabindex')) === '0';
  }
}
