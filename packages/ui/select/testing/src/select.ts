import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporDescribeFilters, oporHarnessLabel } from '@opor/ui/internal';
import type { OporSelectSize, OporSelectVariant } from '@opor/ui/select';

export interface OporSelectOptionHarnessFilters extends BaseHarnessFilters {
  /** The label of the option, as a string or a pattern. */
  text?: string | RegExp;
  selected?: boolean;
}

/** Test harness for one option of an open `opor-select` (it lives in the CDK overlay). */
export class OporSelectOptionHarness extends ComponentHarness {
  static hostSelector = '[role="option"]';

  private readonly labelEl = this.locatorFor('.option-label');
  private readonly hintEl = this.locatorForOptional('.option-hint');

  static with(options: OporSelectOptionHarnessFilters = {}): HarnessPredicate<OporSelectOptionHarness> {
    return new HarnessPredicate(OporSelectOptionHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected);
  }

  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async getHint(): Promise<string> {
    return (await (await this.hintEl())?.text()) ?? '';
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  /** The highlighted option (aria-activedescendant of the combobox). */
  async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-active')) !== null;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async getId(): Promise<string> {
    return (await (await this.host()).getAttribute('id')) ?? '';
  }
}

export interface OporSelectHarnessFilters extends BaseHarnessFilters {
  /** The text it shows (the selected option, or the placeholder). */
  valueText?: string | RegExp;
  disabled?: boolean;
}

/** Test harness for `opor-select`. */
export class OporSelectHarness extends ComponentHarness {
  static hostSelector = 'opor-select';

  private readonly textEl = this.locatorFor('.text');
  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporSelectHarnessFilters = {}): HarnessPredicate<OporSelectHarness> {
    return new HarnessPredicate(OporSelectHarness, options)
      .addOption('valueText', options.valueText, (harness, text) => HarnessPredicate.stringMatches(harness.getValueText(), text))
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  /** The text it shows: the selected option's label, or the placeholder. */
  async getValueText(): Promise<string> {
    return (await this.textEl()).text();
  }

  /** No option matches the value: it shows the placeholder. */
  async isEmpty(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-placeholder')) !== null;
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Opens the list with a click (no-op when it is open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  /** Closes the list with Escape, without changing the value. */
  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  /** The combobox has focus (it keeps it while the list is open). */
  async isTriggerFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /** The name of the open listbox (its aria-label, else the text it is labelled by), or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    const list = await (await this.host()).getAttribute('aria-controls');
    return oporHarnessLabel(this.documentRoot, list ? await this.documentRoot.locatorForOptional(`#${list}`)() : null);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the combobox (`TestKey.DOWN_ARROW`, `'m'`…), as a keyboard user would. */
  async press(key: TestKey | string, modifiers: { alt?: boolean } = {}): Promise<void> {
    return (await this.host()).sendKeys(modifiers, key);
  }

  /** The options of the open list. */
  async getOptions(filters: OporSelectOptionHarnessFilters = {}): Promise<OporSelectOptionHarness[]> {
    const list = await (await this.host()).getAttribute('aria-controls');
    if (!list) return [];
    return this.documentRoot.locatorForAll(OporSelectOptionHarness.with({ ...filters, ancestor: `#${list}` }))();
  }

  /** Opens the list and returns the selected option (null when no option matches the value). */
  async getSelected(): Promise<OporSelectOptionHarness | null> {
    await this.open();
    const [option] = await this.getOptions({ selected: true });
    return option ?? null;
  }

  /** Opens the list and picks the first option that matches. */
  async select(filters: OporSelectOptionHarnessFilters): Promise<void> {
    await this.open();
    const [option] = await this.getOptions(filters);
    if (!option) throw new Error(`OporSelectHarness: no option matches ${oporDescribeFilters(filters)}`);
    await option.click();
  }

  /** The option highlighted by aria-activedescendant, while the list is open. */
  async getActiveOptionText(): Promise<string | null> {
    const id = await (await this.host()).getAttribute('aria-activedescendant');
    if (!id) return null;
    const [option] = await this.documentRoot.locatorForAll(OporSelectOptionHarness.with({ selector: `#${id}` }))();
    return option ? option.getText() : null;
  }

  /** The listbox's accessible name source: its aria-labelledby, or its aria-label. */
  async getListName(): Promise<{ labelledBy: string | null; label: string | null }> {
    const list = await (await this.host()).getAttribute('aria-controls');
    const [el] = list ? await this.documentRoot.locatorForAll(`#${list}`)() : [];
    return { labelledBy: (await el?.getAttribute('aria-labelledby')) ?? null, label: (await el?.getAttribute('aria-label')) ?? null };
  }

  async getId(): Promise<string> {
    return (await (await this.host()).getAttribute('id')) ?? '';
  }

  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.host()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  /** `disabled`, or disabled by the form. */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isRequired(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-required')) === 'true';
  }

  async getSize(): Promise<OporSelectSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporSelectSize;
  }

  async getVariant(): Promise<OporSelectVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporSelectVariant;
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
