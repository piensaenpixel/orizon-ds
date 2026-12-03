import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporTableHarnessFilters extends BaseHarnessFilters {
  /** The table's caption, as a string or a pattern. */
  caption?: string | RegExp;
}

export interface OporTableRowHarnessFilters extends BaseHarnessFilters {
  /** The text of the row's first cell, as a string or a pattern. */
  text?: string | RegExp;
  selected?: boolean;
}

/** Test harness for a row of `opor-table`. */
export class OporTableRowHarness extends ComponentHarness {
  static hostSelector = 'tr[data-opor-table-row]';

  private readonly cells = this.locatorForAll('th, td');
  private readonly link = this.locatorForOptional('.open');

  static with(options: OporTableRowHarnessFilters = {}): HarnessPredicate<OporTableRowHarness> {
    return new HarnessPredicate(OporTableRowHarness, options)
      .addOption('text', options.text, async (harness, text) => HarnessPredicate.stringMatches((await harness.getCellTexts())[0] ?? '', text))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected);
  }

  /** The text of each cell, in column order. */
  async getCellTexts(): Promise<string[]> {
    const cells = await this.cells();
    return Promise.all(cells.map(async (c) => (await c.text({ exclude: '.sub, [data-opor-own], .opor-visually-hidden' })).trim()));
  }

  /** Clicks the row itself (the mouse path of a clickable table). */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Clicks the primary cell's link (the keyboard path of a clickable table). Throws when the table is not clickable. */
  async open(): Promise<void> {
    const link = await this.link();
    if (!link) throw new Error('OporTableRowHarness: the row has no link (is the table isClickable?)');
    return link.click();
  }

  async isClickable(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-clickable')) !== null;
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-selected')) !== null;
  }
}

/** Test harness for `opor-table`. */
export class OporTableHarness extends ComponentHarness {
  static hostSelector = 'opor-table';

  private readonly captionEl = this.locatorForOptional('caption');
  private readonly headers = this.locatorForAll('thead th');
  private readonly scroll = this.locatorFor('.scroll');
  private readonly emptyRow = this.locatorForOptional('tr.empty td');

  static with(options: OporTableHarnessFilters = {}): HarnessPredicate<OporTableHarness> {
    return new HarnessPredicate(OporTableHarness, options).addOption('caption', options.caption, async (harness, caption) =>
      HarnessPredicate.stringMatches(await harness.getCaption(), caption),
    );
  }

  /** The hidden caption, or null. */
  async getCaption(): Promise<string | null> {
    const el = await this.captionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The header labels, in column order. */
  async getHeaderTexts(): Promise<string[]> {
    return Promise.all((await this.headers()).map(async (h) => (await h.text()).trim()));
  }

  /** The rows, optionally filtered. */
  async getRows(filters: OporTableRowHarnessFilters = {}): Promise<OporTableRowHarness[]> {
    return this.locatorForAll(OporTableRowHarness.with(filters))();
  }

  /** The text of every cell, row by row. */
  async getCellTexts(): Promise<string[][]> {
    return Promise.all((await this.getRows()).map((r) => r.getCellTexts()));
  }

  /** It has no rows. */
  async isEmpty(): Promise<boolean> {
    return !!(await this.emptyRow());
  }

  /** What an empty table shows, or null when it has rows. */
  async getEmptyText(): Promise<string | null> {
    const el = await this.emptyRow();
    return el ? (await el.text()).trim() : null;
  }

  /** It scrolls sideways and takes a Tab stop. */
  async isScrollStop(): Promise<boolean> {
    return (await (await this.scroll()).getAttribute('tabindex')) === '0';
  }

  async isDense(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-dense')) !== null;
  }
}
