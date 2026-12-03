import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporToggleHarness } from '@opor/ui/toggle/testing';
import type { OporSettingGroupLevel } from '@opor/ui/setting';

export interface OporSettingRowHarnessFilters extends BaseHarnessFilters {
  /** The setting's title, as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-setting-row`. */
export class OporSettingRowHarness extends ComponentHarness {
  static hostSelector = 'opor-setting-row';

  private readonly titleEl = this.locatorFor('.title');
  private readonly descriptionEl = this.locatorForOptional('.description');
  private readonly toggle = this.locatorForOptional(OporToggleHarness.with({ selector: '.toggle' }));

  static with(options: OporSettingRowHarnessFilters = {}): HarnessPredicate<OporSettingRowHarness> {
    return new HarnessPredicate(OporSettingRowHarness, options).addOption('title', options.title, (harness, title) =>
      HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl()).text()).trim();
  }

  /** The description, or null. */
  async getDescription(): Promise<string | null> {
    const el = await this.descriptionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The row's own Toggle (`[(isChecked)]`), or null when its control is its content. */
  async getToggle(): Promise<OporToggleHarness | null> {
    return this.toggle();
  }

  /** The row's own Toggle is on. Throws when the row has none. */
  async isChecked(): Promise<boolean> {
    const toggle = await this.toggle();
    if (!toggle) throw new Error('This SettingRow has no Toggle of its own ([(isChecked)]).');
    return toggle.isChecked();
  }

  /** The row is a group named by its title (several controls, or a button). */
  async isGroup(): Promise<boolean> {
    return (await (await this.host()).getAttribute('role')) === 'group';
  }

  /** The title's id (`titleId`). */
  async getTitleId(): Promise<string | null> {
    return (await this.titleEl()).getAttribute('id');
  }
}

export interface OporSettingGroupHarnessFilters extends BaseHarnessFilters {
  /** The group's title, as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-setting-group`. */
export class OporSettingGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-setting-group';

  private readonly heading = this.locatorForOptional('.title');
  private readonly descriptionEl = this.locatorForOptional('.description');
  private readonly actions = this.locatorFor('.actions');

  static with(options: OporSettingGroupHarnessFilters = {}): HarnessPredicate<OporSettingGroupHarness> {
    return new HarnessPredicate(OporSettingGroupHarness, options).addOption('title', options.title, (harness, title) =>
      HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  /** The heading's text, or null without a title. */
  async getTitle(): Promise<string | null> {
    const el = await this.heading();
    return el ? (await el.text()).trim() : null;
  }

  /** The heading level (2 to 6), or null without a title. */
  async getLevel(): Promise<OporSettingGroupLevel | null> {
    const el = await this.heading();
    if (!el) return null;
    return Number((await el.getProperty<string>('tagName')).slice(1)) as OporSettingGroupLevel;
  }

  async getDescription(): Promise<string | null> {
    const el = await this.descriptionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The text of `[slot=actions]`. */
  async getActionsText(): Promise<string> {
    return (await (await this.actions()).text()).trim();
  }

  /** The rows, filtered. */
  async getRows(filters: OporSettingRowHarnessFilters = {}): Promise<OporSettingRowHarness[]> {
    return this.locatorForAll(OporSettingRowHarness.with(filters))();
  }
}
