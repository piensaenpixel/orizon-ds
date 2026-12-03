import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporTabHarnessFilters extends BaseHarnessFilters {
  /** The tab's visible text, as a string or a pattern. */
  text?: string | RegExp;
  selected?: boolean;
  disabled?: boolean;
}

export interface OporTabsHarnessFilters extends BaseHarnessFilters {
  /** The list's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

export interface OporTabPanelHarnessFilters extends BaseHarnessFilters {
  /** Only the panel on screen (true) or the hidden ones (false). */
  shown?: boolean;
}

/** Test harness for `button[opor-tab]`. */
export class OporTabHarness extends ComponentHarness {
  static hostSelector = 'button[opor-tab]';

  private readonly textEl = this.locatorFor('.text');

  static with(options: OporTabHarnessFilters = {}): HarnessPredicate<OporTabHarness> {
    return new HarnessPredicate(OporTabHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the tab (`TestKey.RIGHT_ARROW`…), as a keyboard user would. */
  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The visible text, without the icon. */
  async getText(): Promise<string> {
    return (await (await this.textEl()).text()).trim();
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  /** Whether Tab reaches it: only the selected tab (or the first enabled one) does. */
  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getProperty<number>('tabIndex')) >= 0;
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `opor-tabs`. */
export class OporTabsHarness extends ComponentHarness {
  static hostSelector = 'opor-tabs';

  static with(options: OporTabsHarnessFilters = {}): HarnessPredicate<OporTabsHarness> {
    return new HarnessPredicate(OporTabsHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The tabs, optionally filtered. */
  async getItems(filters: OporTabHarnessFilters = {}): Promise<OporTabHarness[]> {
    return this.locatorForAll(OporTabHarness.with(filters))();
  }

  /** The selected tab, or null. */
  async getSelected(): Promise<OporTabHarness | null> {
    return this.locatorForOptional(OporTabHarness.with({ selected: true }))();
  }

  /** Clicks the first tab that matches. */
  async select(filters: OporTabHarnessFilters): Promise<void> {
    const [tab] = await this.getItems(filters);
    if (!tab) throw new Error(`OporTabsHarness: no tab matches ${oporDescribeFilters(filters)}`);
    return tab.click();
  }

  /** The list's name: its `label` (aria-label), or null. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }
}

/** Test harness for `opor-tab-panel`. */
export class OporTabPanelHarness extends ComponentHarness {
  static hostSelector = 'opor-tab-panel';

  static with(options: OporTabPanelHarnessFilters = {}): HarnessPredicate<OporTabPanelHarness> {
    return new HarnessPredicate(OporTabPanelHarness, options).addOption('shown', options.shown, async (harness, shown) => (await harness.isShown()) === shown);
  }

  async getText(): Promise<string> {
    return (await (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  async isShown(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }

  /** The id of the tab that names it, or null. */
  async getLabelledBy(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-labelledby');
  }

  /** Whether Tab stops on the panel itself (nothing inside can take focus). */
  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }
}
