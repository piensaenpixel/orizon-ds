import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporNavItemHarness, type OporNavItemHarnessFilters } from '@opor/ui/nav-item/testing';

export interface OporNavGroupHarnessFilters extends BaseHarnessFilters {
  /** The heading, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-nav-group`. */
export class OporNavGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-nav-group';

  private readonly labelEl = this.locatorForOptional('.header .label');
  private readonly countEl = this.locatorForOptional('.header .count');
  private readonly toggleButton = this.locatorForOptional('.toggle');

  static with(options: OporNavGroupHarnessFilters = {}): HarnessPredicate<OporNavGroupHarness> {
    return new HarnessPredicate(OporNavGroupHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The heading (also while collapsed, when it is hidden but still names the group), or '' without one. */
  async getLabel(): Promise<string | null> {
    const el = await this.labelEl();
    return el ? (await el.text()).trim() || null : null;
  }

  /** The count beside the heading, or null. */
  async getCount(): Promise<string | null> {
    const el = await this.countEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The heading is a button that folds the rows. */
  async isFoldable(): Promise<boolean> {
    return (await this.toggleButton()) !== null;
  }

  /** The rows show (always true for a group that does not fold). */
  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-open')) !== null;
  }

  async isCollapsed(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-collapsed')) !== null;
  }

  /** Folds or unfolds the rows. */
  async toggle(): Promise<void> {
    const button = await this.toggleButton();
    if (!button) throw new Error('This nav group does not fold: give it a label and isCollapsible.');
    await button.click();
  }

  async getItems(filters: OporNavItemHarnessFilters = {}): Promise<OporNavItemHarness[]> {
    return this.locatorForAll(OporNavItemHarness.with(filters))();
  }
}
