import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporNavItemHarnessFilters extends BaseHarnessFilters {
  /** The label, as a string or a pattern. */
  label?: string | RegExp;
  isCurrent?: boolean;
}

/** Test harness for `button[opor-nav-item]` and `a[opor-nav-item]`. */
export class OporNavItemHarness extends ComponentHarness {
  static hostSelector = 'button[opor-nav-item], a[opor-nav-item]';

  private readonly text = this.locatorForOptional('.text');
  private readonly countEl = this.locatorForOptional('.count');
  private readonly kbd = this.locatorForOptional('.kbd');
  private readonly tip = this.documentRootLocatorFactory().locatorForOptional('.opor-tooltip-panel');

  static with(options: OporNavItemHarnessFilters = {}): HarnessPredicate<OporNavItemHarness> {
    return new HarnessPredicate(OporNavItemHarness, options)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('isCurrent', options.isCurrent, async (harness, current) => (await harness.isCurrent()) === current);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** The label: the visible text, or the first part of the aria-label while collapsed. */
  async getLabel(): Promise<string | null> {
    const text = await this.text();
    if (text) return (await text.text()).trim() || null;
    const name = await (await this.host()).getAttribute('aria-label');
    return name ? name.split(', ')[0] : null;
  }

  /** The accessible name while collapsed (label and count), or null when the visible text names it. */
  async getCollapsedName(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async isCurrent(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-current')) === 'page';
  }

  async isCollapsed(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-collapsed')) !== null;
  }

  /** True or false for a folder of a tree, null for an item that is not a folder. */
  async isExpanded(): Promise<boolean | null> {
    const value = await (await this.host()).getAttribute('aria-expanded');
    return value === null ? null : value === 'true';
  }

  async getLevel(): Promise<number> {
    return Number((await (await this.host()).getAttribute('data-level')) ?? 0);
  }

  /** The count shown, or null. */
  async getCount(): Promise<string | null> {
    const el = await this.countEl();
    return el ? (await el.text()).trim() : null;
  }

  async getShortcut(): Promise<string | null> {
    const el = await this.kbd();
    return el ? (await el.text()).trim() : null;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  /** Focuses it, which shows its tooltip when it has one (collapsed, or a cut label), and returns the text or null. */
  async getTooltipText(): Promise<string | null> {
    await this.focus();
    const tip = await this.tip();
    return tip ? (await tip.text()).trim() : null;
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }
}
