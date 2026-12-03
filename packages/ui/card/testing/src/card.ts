import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporCardLevel } from '@opor/ui/card';

export interface OporCardHarnessFilters extends BaseHarnessFilters {
  /** The card's title, as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-card`. */
export class OporCardHarness extends ComponentHarness {
  static hostSelector = 'opor-card';

  private readonly heading = this.locatorForOptional('.title');
  private readonly metaEl = this.locatorForOptional('.meta');
  private readonly body = this.locatorFor('.body');
  private readonly foot = this.locatorFor('.foot');

  static with(options: OporCardHarnessFilters = {}): HarnessPredicate<OporCardHarness> {
    return new HarnessPredicate(OporCardHarness, options).addOption('title', options.title, (harness, title) =>
      HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  /** The heading's text, or null when the card has no title. */
  async getTitle(): Promise<string | null> {
    const el = await this.heading();
    return (el && (await el.text()).trim()) || null;
  }

  /** The heading level (2 to 6), or null without a title. */
  async getLevel(): Promise<OporCardLevel | null> {
    const el = await this.heading();
    if (!el) return null;
    const tag = await el.getProperty<string>('tagName');
    return Number(tag.slice(1)) as OporCardLevel;
  }

  /** The heading's id (`titleId`, or a generated one), or null without a title. */
  async getTitleId(): Promise<string | null> {
    const el = await this.heading();
    return el ? el.getAttribute('id') : null;
  }

  /** The `meta` text, or null. */
  async getMeta(): Promise<string | null> {
    const el = await this.metaEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The body: the default slot. */
  async getText(): Promise<string> {
    return (await this.body()).text({ exclude: '[data-opor-own], .opor-visually-hidden' });
  }

  /** The footer's text, or an empty string. */
  async getFooterText(): Promise<string> {
    return (await this.foot()).text();
  }

  /** A header is drawn: a title, meta or actions. */
  async hasHeader(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-has-head')) !== null;
  }

  async isPadded(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-padded')) !== null;
  }
}
