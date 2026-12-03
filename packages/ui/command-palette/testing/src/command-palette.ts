import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters, type TestElement } from '@angular/cdk/testing';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporCommandPaletteItemHarnessFilters extends BaseHarnessFilters {
  /** The result's label, as a string or a pattern. */
  text?: string | RegExp;
  disabled?: boolean;
}

/** Test harness for one result of an open `opor-command-palette` (it lives in the CDK overlay). */
export class OporCommandPaletteItemHarness extends ComponentHarness {
  static hostSelector = '[role="option"]';

  private readonly labelEl = this.locatorFor('.label');
  private readonly metaEl = this.locatorForOptional('.meta');

  static with(options: OporCommandPaletteItemHarnessFilters = {}): HarnessPredicate<OporCommandPaletteItemHarness> {
    return new HarnessPredicate(OporCommandPaletteItemHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async getText(): Promise<string> {
    return (await (await this.labelEl()).text()).trim();
  }

  /** The grey text after the label, or an empty string. */
  async getMeta(): Promise<string> {
    return ((await (await this.metaEl())?.text()) ?? '').trim();
  }

  /** The active result (aria-activedescendant of the field). */
  async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-active')) !== null;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async getId(): Promise<string> {
    return (await (await this.host()).getAttribute('id')) ?? '';
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}

export interface OporCommandPaletteHarnessFilters extends BaseHarnessFilters {
  /** The dialog's name (aria-label), as a string or a pattern. Only an open palette has one. */
  label?: string | RegExp;
}

/**
 * Test harness for `opor-command-palette`. It hosts on the component and finds the dialog (the CDK container, at the
 * end of the page) by the component's dialog id.
 *
 * No `open()`: a surface opens from the page (`[(isOpen)]`), not from a trigger of its own; open it the way the page
 * does, then read it.
 */
export class OporCommandPaletteHarness extends ComponentHarness {
  static hostSelector = 'opor-command-palette';

  static with(options: OporCommandPaletteHarnessFilters = {}): HarnessPredicate<OporCommandPaletteHarness> {
    return new HarnessPredicate(OporCommandPaletteHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  private readonly documentRoot = this.documentRootLocatorFactory();

  private async selector(inner = ''): Promise<string | null> {
    const id = await (await this.host()).getAttribute('data-opor-dialog-id');
    return id ? `#${id} ${inner}`.trim() : null;
  }

  private async find(inner: string): Promise<TestElement | null> {
    const s = await this.selector(inner);
    return s ? this.documentRoot.locatorForOptional(s)() : null;
  }

  async isOpen(): Promise<boolean> {
    return (await this.find('')) !== null;
  }

  /** The dialog's name (aria-label), or null while closed. */
  async getLabel(): Promise<string | null> {
    return (await (await this.find(''))?.getAttribute('aria-label')) ?? null;
  }

  private async input(): Promise<TestElement> {
    const el = await this.find('input[role="combobox"]');
    if (!el) throw new Error('OporCommandPaletteHarness: the palette is closed');
    return el;
  }

  /** The query in the field. */
  async getQuery(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /** Types a query, as the person would (replaces what is there). */
  async search(text: string): Promise<void> {
    const input = await this.input();
    await input.clear();
    if (text) await input.sendKeys(text);
  }

  /** Presses keys in the field (Up, Down, Enter, Escape). */
  async sendKeys(...keys: (string | TestKey)[]): Promise<void> {
    return (await this.input()).sendKeys(...keys);
  }

  /** The results shown, filtered by `text` and `disabled`. */
  async getItems(filters: OporCommandPaletteItemHarnessFilters = {}): Promise<OporCommandPaletteItemHarness[]> {
    const s = await this.selector();
    if (!s) return [];
    return this.documentRoot.locatorForAll(OporCommandPaletteItemHarness.with({ ...filters, ancestor: s }))();
  }

  /** The active result, or null. */
  async getActive(): Promise<OporCommandPaletteItemHarness | null> {
    for (const item of await this.getItems()) if (await item.isActive()) return item;
    return null;
  }

  /** The titles of the groups shown. */
  async getGroupTitles(): Promise<string[]> {
    const s = await this.selector('.group-title');
    if (!s) return [];
    return Promise.all((await this.documentRoot.locatorForAll(s)()).map(async (el) => (await el.text()).trim()));
  }

  /** Clicks the first result that matches; throws when none does. */
  async select(filters: OporCommandPaletteItemHarnessFilters = {}): Promise<void> {
    const [item] = await this.getItems(filters);
    if (!item) throw new Error(`OporCommandPaletteHarness: no result matches ${oporDescribeFilters(filters)}`);
    return item.click();
  }

  /** The text shown when nothing matches, or an empty string. */
  async getEmptyText(): Promise<string> {
    const el = await this.find('.empty');
    return el ? (await el.text()).trim() : '';
  }

  /** Closes it as the person would: Escape (it has no close button). */
  async close(): Promise<void> {
    const dialog = await this.find('');
    if (dialog) await (await this.input()).sendKeys(TestKey.ESCAPE);
  }
}
