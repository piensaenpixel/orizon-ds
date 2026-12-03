import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporMultiSelectOptionHarnessFilters extends BaseHarnessFilters {
  /** The label of the option ("All" for All), as a string or a pattern. */
  text?: string | RegExp;
  isChecked?: boolean;
  disabled?: boolean;
}

/** Test harness for one option of an open MultiSelect (it lives in the CDK overlay). */
export class OporMultiSelectOptionHarness extends ComponentHarness {
  static hostSelector = '.opor-multi-select-option';

  private readonly labelEl = this.locatorFor('.label');
  private readonly hintEl = this.locatorForOptional('.hint');

  static with(options: OporMultiSelectOptionHarnessFilters = {}): HarnessPredicate<OporMultiSelectOptionHarness> {
    return new HarnessPredicate(OporMultiSelectOptionHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('isChecked', options.isChecked, async (harness, checked) => (await harness.isChecked()) === checked)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async getHint(): Promise<string> {
    return (await (await this.hintEl())?.text()) ?? '';
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /** Whether it is the All option. */
  async isAll(): Promise<boolean> {
    return (await this.host()).hasClass('all');
  }

  /** Ticks or unticks it. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }
}

export interface OporMultiSelectHarnessFilters extends BaseHarnessFilters {
  /** What the button shows ("All", "CORE, BATCH +2"). */
  valueText?: string | RegExp;
}

/**
 * Test harness for a MultiSelect (`opor-multi-select`). Its button is inside; the panel renders at the end of the page,
 * so it is found by the button's `aria-controls` from the document root.
 */
export class OporMultiSelectHarness extends ComponentHarness {
  static hostSelector = '.opor-multi-select';

  private readonly trigger = this.locatorFor('.trigger');
  private readonly textEl = this.locatorFor('.trigger .text');
  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporMultiSelectHarnessFilters = {}): HarnessPredicate<OporMultiSelectHarness> {
    return new HarnessPredicate(OporMultiSelectHarness, options).addOption('valueText', options.valueText, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getValueText(), text),
    );
  }

  /** What the button shows. */
  async getValueText(): Promise<string> {
    return (await this.textEl()).text();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.trigger()).getProperty<boolean>('disabled');
  }

  async isTriggerFocused(): Promise<boolean> {
    return (await this.trigger()).isFocused();
  }

  /** The button's name sources: its aria-labelledby ids, or its aria-label. */
  async getTriggerName(): Promise<{ labelledBy: string | null; label: string | null }> {
    const t = await this.trigger();
    return { labelledBy: await t.getAttribute('aria-labelledby'), label: await t.getAttribute('aria-label') };
  }

  /** The name of the open panel ("Choose schemas"), or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    return (await (await this.panel())?.getAttribute('aria-label')) ?? null;
  }

  /** Opens it with a click on the button (no-op when it is open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.trigger()).click();
  }

  /** Closes it as a keyboard user would: Escape in the panel (twice when there is search text). */
  async close(): Promise<void> {
    for (let i = 0; i < 2 && (await this.isOpen()); i++) {
      const panel = await this.panel();
      const focused = await this.documentRoot.locatorForOptional(`#${await this.panelId()} :focus`)();
      await (focused ?? panel)?.sendKeys(TestKey.ESCAPE);
    }
  }

  /** Opens it and types in its search field. */
  async search(text: string): Promise<void> {
    await this.open();
    const input = await this.searchInput();
    await input.clear();
    if (text) await input.sendKeys(text);
  }

  /** The search text, or '' while it is closed. */
  async getSearchText(): Promise<string> {
    return (await this.isOpen()) ? (await this.searchInput()).getProperty<string>('value') : '';
  }

  /** The options shown in the open panel, All first (none while it is closed). */
  async getItems(filters: OporMultiSelectOptionHarnessFilters = {}): Promise<OporMultiSelectOptionHarness[]> {
    const id = await this.panelId();
    if (!id) return [];
    return this.documentRoot.locatorForAll(OporMultiSelectOptionHarness.with({ ...filters, ancestor: `#${id}` }))();
  }

  /** Opens it and ticks (or unticks) the first option that matches; the panel stays open. */
  async select(filters: OporMultiSelectOptionHarnessFilters): Promise<void> {
    await this.open();
    const [item] = await this.getItems(filters);
    if (!item) throw new Error(`OporMultiSelectHarness: no option matches ${oporDescribeFilters(filters)}`);
    await item.click();
  }

  /** The labels of the ticked options (empty when All is ticked). Opens it to read them. */
  async getChecked(): Promise<string[]> {
    await this.open();
    const out: string[] = [];
    for (const item of await this.getItems({ isChecked: true })) if (!(await item.isAll())) out.push(await item.getText());
    return out;
  }

  private async panelId(): Promise<string | null> {
    return (await this.trigger()).getAttribute('aria-controls');
  }

  private async panel() {
    const id = await this.panelId();
    return id ? this.documentRoot.locatorForOptional(`#${id}`)() : null;
  }

  private async searchInput() {
    const id = await this.panelId();
    if (!id) throw new Error('OporMultiSelectHarness: the panel is closed');
    return this.documentRoot.locatorFor(`#${id} input`)();
  }
}
