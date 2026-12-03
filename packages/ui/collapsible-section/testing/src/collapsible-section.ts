import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporCollapsibleSectionHarnessFilters extends BaseHarnessFilters {
  /** The section's title, as a string or a pattern. */
  title?: string | RegExp;
  expanded?: boolean;
}

/** Test harness for `opor-collapsible-section`. */
export class OporCollapsibleSectionHarness extends ComponentHarness {
  static hostSelector = 'opor-collapsible-section';

  private readonly trigger = this.locatorFor('.trigger');
  private readonly titleEl = this.locatorFor('.title');
  private readonly extraEl = this.locatorFor('.extra');
  private readonly heading = this.locatorFor('.heading');
  private readonly content = this.locatorFor('.content');

  static with(options: OporCollapsibleSectionHarnessFilters = {}): HarnessPredicate<OporCollapsibleSectionHarness> {
    return new HarnessPredicate(OporCollapsibleSectionHarness, options)
      .addOption('title', options.title, (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title))
      .addOption('expanded', options.expanded, async (harness, expanded) => (await harness.isExpanded()) === expanded);
  }

  async getTitle(): Promise<string | null> {
    return (await (await this.titleEl()).text()).trim() || null;
  }

  /** The end-side text: `extra` and `[slot=extra]`. */
  async getExtra(): Promise<string> {
    return (await (await this.extraEl()).text()).trim();
  }

  /** The heading level of the header, 2 to 6. */
  async getLevel(): Promise<number> {
    return Number(await (await this.heading()).getAttribute('aria-level'));
  }

  async isExpanded(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-expanded')) === 'true';
  }

  async isForcedOpen(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-disabled')) === 'true';
  }

  /** Clicks the header, as the person would. */
  async toggle(): Promise<void> {
    return (await this.trigger()).click();
  }

  async expand(): Promise<void> {
    if (!(await this.isExpanded())) await this.toggle();
  }

  async collapse(): Promise<void> {
    if (await this.isExpanded()) await this.toggle();
  }

  /** The content's text (empty while folded). */
  async getText(): Promise<string> {
    if (!(await this.isExpanded())) return '';
    return (await (await this.content()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  async focus(): Promise<void> {
    return (await this.trigger()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.trigger()).isFocused();
  }
}
