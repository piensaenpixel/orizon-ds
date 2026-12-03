import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporBreadcrumbItemHarnessFilters extends BaseHarnessFilters {
  /** The visible text, as a string or a pattern. */
  text?: string | RegExp;
  isCurrent?: boolean;
}

export type OporBreadcrumbHarnessFilters = BaseHarnessFilters;

/** Test harness for one `opor-breadcrumb-item`. */
export class OporBreadcrumbItemHarness extends ComponentHarness {
  static hostSelector = 'opor-breadcrumb-item';

  private readonly action = this.locatorForOptional('.crumb > a, .crumb > button');

  static with(options: OporBreadcrumbItemHarnessFilters = {}): HarnessPredicate<OporBreadcrumbItemHarness> {
    return new HarnessPredicate(OporBreadcrumbItemHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('isCurrent', options.isCurrent, async (harness, current) => (await harness.isCurrent()) === current);
  }

  /** The visible text, without the separator. */
  async getText(): Promise<string> {
    return (await (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  /** The current page: aria-current="page" on what names it. */
  async isCurrent(): Promise<boolean> {
    return (await this.locatorForOptional('[aria-current="page"]')()) !== null;
  }

  /** It holds a link (`<a href>`). */
  async isLink(): Promise<boolean> {
    const el = await this.action();
    return !!el && (await el.getProperty<string>('tagName')) === 'A';
  }

  async getHref(): Promise<string | null> {
    const el = await this.action();
    return el ? el.getAttribute('href') : null;
  }

  /** Clicks its link or button. Throws when the item is plain text. */
  async click(): Promise<void> {
    const el = await this.action();
    if (!el) throw new Error('This breadcrumb item has no link or button to click.');
    return el.click();
  }
}

/** Test harness for `opor-breadcrumb`. */
export class OporBreadcrumbHarness extends ComponentHarness {
  static hostSelector = 'opor-breadcrumb';

  static with(options: OporBreadcrumbHarnessFilters = {}): HarnessPredicate<OporBreadcrumbHarness> {
    return new HarnessPredicate(OporBreadcrumbHarness, options);
  }

  /** The name of the landmark. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getItems(filters: OporBreadcrumbItemHarnessFilters = {}): Promise<OporBreadcrumbItemHarness[]> {
    return this.locatorForAll(OporBreadcrumbItemHarness.with(filters))();
  }

  /** The current page, or null. */
  async getCurrent(): Promise<OporBreadcrumbItemHarness | null> {
    return this.locatorForOptional(OporBreadcrumbItemHarness.with({ isCurrent: true }))();
  }
}
