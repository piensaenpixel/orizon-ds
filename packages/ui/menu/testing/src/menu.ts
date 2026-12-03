import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporDescribeFilters, oporHarnessLabel } from '@opor/ui/internal';

export interface OporMenuItemHarnessFilters extends BaseHarnessFilters {
  /** The visible text of the item (its label), as a string or a pattern. */
  text?: string | RegExp;
  disabled?: boolean;
}

/** Test harness for one item of an open menu (it lives in the CDK overlay). */
export class OporMenuItemHarness extends ComponentHarness {
  static hostSelector = '.opor-menu-item';

  private readonly labelEl = this.locatorFor('.label');
  private readonly hintEl = this.locatorForOptional('.hint');

  static with(options: OporMenuItemHarnessFilters = {}): HarnessPredicate<OporMenuItemHarness> {
    return new HarnessPredicate(OporMenuItemHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  /** The label, without the hint. */
  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async getHint(): Promise<string> {
    return (await (await this.hintEl())?.text()) ?? '';
  }

  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    return (await host.getAttribute('aria-disabled')) === 'true' || (await host.getProperty<boolean>('disabled'));
  }

  /** null for an action; true or false for a choice. */
  async isChecked(): Promise<boolean | null> {
    const host = await this.host();
    const value = (await host.getAttribute('aria-checked')) ?? (await host.getAttribute('aria-pressed'));
    return value === null ? null : value === 'true';
  }

  async isCurrent(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-current')) === 'true';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}

export interface OporMenuHarnessFilters extends BaseHarnessFilters {
  /** The text of the trigger. */
  triggerText?: string | RegExp;
}

/**
 * Test harness for a Menu, hosted on its trigger (`[oporMenuTrigger]`): the panel renders at the end of the page, so
 * it is found by the trigger's `aria-controls` from the document root.
 */
export class OporMenuHarness extends ComponentHarness {
  static hostSelector = '[data-opor-menu-trigger]';

  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporMenuHarnessFilters = {}): HarnessPredicate<OporMenuHarness> {
    return new HarnessPredicate(OporMenuHarness, options).addOption('triggerText', options.triggerText, async (harness, text) =>
      HarnessPredicate.stringMatches((await harness.host()).text(), text),
    );
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Opens it with a click on the trigger (no-op when it is open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  /** Closes it as a keyboard user would: Escape on the focused item (no-op when it is closed). */
  async close(): Promise<void> {
    if (!(await this.isOpen())) return;
    const panel = await this.panel();
    if (panel) await panel.sendKeys(TestKey.ESCAPE);
  }

  /** Presses a key on the trigger (ArrowDown, ArrowUp). */
  async pressOnTrigger(key: TestKey): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** Presses a key in the open panel, on the focused item. */
  async press(key: TestKey | string): Promise<void> {
    const panel = await this.panel();
    if (!panel) throw new Error('OporMenuHarness: the menu is closed');
    const focused = await this.documentRoot.locatorForOptional(`#${await this.panelId()} :focus`)();
    await (focused ?? panel).sendKeys(key);
  }

  /** The items of the open menu (none while it is closed). */
  async getItems(filters: OporMenuItemHarnessFilters = {}): Promise<OporMenuItemHarness[]> {
    const id = await this.panelId();
    if (!id) return [];
    return this.documentRoot.locatorForAll(OporMenuItemHarness.with({ ...filters, ancestor: `#${id}` }))();
  }

  /** Opens the menu and clicks the first item that matches. */
  async select(filters: OporMenuItemHarnessFilters): Promise<void> {
    await this.open();
    const [item] = await this.getItems(filters);
    if (!item) throw new Error(`OporMenuHarness: no item matches ${oporDescribeFilters(filters)}`);
    await item.click();
  }

  /** The text of the focused item, or null. */
  async getFocusedItemText(): Promise<string | null> {
    for (const item of await this.getItems()) if (await item.isFocused()) return item.getText();
    return null;
  }

  async isTriggerFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /** The name of the open panel (its aria-label, else the text it is labelled by), or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    return oporHarnessLabel(this.documentRoot, await this.panel());
  }

  /** The menu's accessible name source. */
  async getPanelName(): Promise<{ labelledBy: string | null; label: string | null }> {
    const panel = await this.panel();
    return { labelledBy: (await panel?.getAttribute('aria-labelledby')) ?? null, label: (await panel?.getAttribute('aria-label')) ?? null };
  }

  private async panelId(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-controls');
  }

  private async panel() {
    const id = await this.panelId();
    return id ? this.documentRoot.locatorForOptional(`#${id}`)() : null;
  }
}
