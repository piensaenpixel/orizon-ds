import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporListRowKind, OporListRowsVariant } from '@opor/ui/list-row';

export interface OporListRowHarnessFilters extends BaseHarnessFilters {
  /** The row's title, as a string or a pattern. */
  title?: string | RegExp;
  /** Picked (aria-pressed="true"). */
  selected?: boolean;
}

/** Test harness for `opor-list-row`. */
export class OporListRowHarness extends ComponentHarness {
  static hostSelector = 'opor-list-row';

  private readonly row = this.locatorFor('.entry');
  private readonly titleEl = this.locatorFor('.title');
  private readonly descriptionEl = this.locatorForOptional('.description');
  private readonly metaEl = this.locatorForOptional('.meta');
  private readonly checkEl = this.locatorForOptional('.check');
  private readonly chevronEl = this.locatorForOptional('.chevron');
  private readonly endEl = this.locatorForOptional('.end');

  static with(options: OporListRowHarnessFilters = {}): HarnessPredicate<OporListRowHarness> {
    return new HarnessPredicate(OporListRowHarness, options)
      .addOption('title', options.title, (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected);
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl()).text()).trim();
  }

  /** The second line, or null. */
  async getDescription(): Promise<string | null> {
    const el = await this.descriptionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The `meta` text, or null. */
  async getMeta(): Promise<string | null> {
    const el = await this.metaEl();
    return el ? (await el.text()).trim() : null;
  }

  /** What the row is: a link, a button or static text. */
  async getKind(): Promise<OporListRowKind> {
    return (await (await this.host()).getAttribute('data-kind')) as OporListRowKind;
  }

  /** Picked: aria-pressed="true" on the row. */
  async isSelected(): Promise<boolean> {
    return (await (await this.row()).getAttribute('aria-pressed')) === 'true';
  }

  /** The row can be picked (a toggle with aria-pressed). */
  async isSelectable(): Promise<boolean> {
    return (await (await this.row()).getAttribute('aria-pressed')) !== null;
  }

  /** The row's aria-current, or null. */
  async getCurrent(): Promise<string | null> {
    return (await this.row()).getAttribute('aria-current');
  }

  async hasCheck(): Promise<boolean> {
    return !!(await this.checkEl());
  }

  async hasChevron(): Promise<boolean> {
    return !!(await this.chevronEl());
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.row()).getProperty<boolean>('disabled')) === true;
  }

  /** The row's accessible text (title, hidden start label, description, content, meta), as a screen reader reads it. */
  async getText(): Promise<string> {
    return (await (await this.row()).text({ exclude: '[data-opor-own], .end' })).trim();
  }

  /** The title or the description ends in an ellipsis, so the whole text shows in a tooltip. */
  async isCut(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-cut')) !== null;
  }

  /** Clicks the row (button or link). */
  async click(): Promise<void> {
    return (await this.row()).click();
  }

  /** The text of the control in `[slot=end]`, or null. */
  async getEndText(): Promise<string | null> {
    const el = await this.endEl();
    return el ? (await el.text()).trim() : null;
  }
}

/** Test harness for `opor-list-rows`. */
export class OporListRowsHarness extends ComponentHarness {
  static hostSelector = 'opor-list-rows';

  /** The rows, filtered. */
  async getItems(filters: OporListRowHarnessFilters = {}): Promise<OporListRowHarness[]> {
    return this.locatorForAll(OporListRowHarness.with(filters))();
  }

  /** The list's name (`label`), or null. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getVariant(): Promise<OporListRowsVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporListRowsVariant;
  }
}

export interface OporTemplateCardHarnessFilters extends BaseHarnessFilters {
  /** The card's title, as a string or a pattern. */
  title?: string | RegExp;
  selected?: boolean;
}

/** Test harness for `button[opor-template-card]`. */
export class OporTemplateCardHarness extends ComponentHarness {
  static hostSelector = 'button.opor-template-card';

  private readonly titleEl = this.locatorFor('.title');
  private readonly descriptionEl = this.locatorForOptional('.description');
  private readonly metaEl = this.locatorFor('.meta');

  static with(options: OporTemplateCardHarnessFilters = {}): HarnessPredicate<OporTemplateCardHarness> {
    return new HarnessPredicate(OporTemplateCardHarness, options)
      .addOption('title', options.title, (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected);
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl()).text()).trim();
  }

  async getDescription(): Promise<string | null> {
    const el = await this.descriptionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The meta text (`meta` or `[slot=meta]`), or an empty string. */
  async getMeta(): Promise<string> {
    return (await (await this.metaEl()).text({ exclude: '[data-opor-own]' })).trim();
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-pressed')) === 'true';
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}
