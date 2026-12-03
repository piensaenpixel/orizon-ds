import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import type { OporChipVariant } from '@opor/ui/chip';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporChipHarnessFilters extends BaseHarnessFilters {
  /** The chip's label, as a string or a pattern (without the count). */
  text?: string | RegExp;
  selected?: boolean;
  disabled?: boolean;
}

export interface OporChipCheckHarnessFilters extends BaseHarnessFilters {
  /** The chip's text, as a string or a pattern. */
  text?: string | RegExp;
  checked?: boolean;
  disabled?: boolean;
}

export interface OporChipTagHarnessFilters extends BaseHarnessFilters {
  /** The chip's text, as a string or a pattern. */
  text?: string | RegExp;
}

export interface OporChipGroupHarnessFilters extends BaseHarnessFilters {
  /** The group's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `button[opor-chip]`. */
export class OporChipHarness extends ComponentHarness {
  static hostSelector = 'button[opor-chip]';

  private readonly textEl = this.locatorFor('.text');
  private readonly countEl = this.locatorForOptional('.count');

  static with(options: OporChipHarnessFilters = {}): HarnessPredicate<OporChipHarness> {
    return new HarnessPredicate(OporChipHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the chip (`TestKey.RIGHT_ARROW`…), as a keyboard user would. */
  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The label, without the icon and the count. */
  async getText(): Promise<string> {
    return (await (await this.textEl()).text()).trim();
  }

  /** The count after the label, or null. */
  async getCount(): Promise<string | null> {
    const el = await this.countEl();
    return el ? (await el.text()).trim() : null;
  }

  async getVariant(): Promise<OporChipVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporChipVariant;
  }

  /** A filter that is on (`aria-pressed="true"`). */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-pressed')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  /** Whether Tab reaches it (in a ChipGroup only one chip is a Tab stop). */
  async isTabStop(): Promise<boolean> {
    const host = await this.host();
    return !(await host.getProperty<boolean>('disabled')) && (await host.getProperty<number>('tabIndex')) >= 0;
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `button[opor-chip-check]`. */
export class OporChipCheckHarness extends ComponentHarness {
  static hostSelector = 'button[opor-chip-check]';

  private readonly textEl = this.locatorFor('.text');

  static with(options: OporChipCheckHarnessFilters = {}): HarnessPredicate<OporChipCheckHarness> {
    return new HarnessPredicate(OporChipCheckHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('checked', options.checked, async (harness, checked) => (await harness.isChecked()) === checked)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async getText(): Promise<string> {
    return (await (await this.textEl()).text()).trim();
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  /** Disabled, natively or "Coming soon" (`aria-disabled`). */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  async toggle(): Promise<void> {
    return (await this.host()).click();
  }

  async check(): Promise<void> {
    if (!(await this.isChecked())) await this.toggle();
  }

  async uncheck(): Promise<void> {
    if (await this.isChecked()) await this.toggle();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `opor-chip-tag`. */
export class OporChipTagHarness extends ComponentHarness {
  static hostSelector = 'opor-chip-tag';

  private readonly textEl = this.locatorFor('.text');
  private readonly removeButton = this.locatorFor('.remove');

  static with(options: OporChipTagHarnessFilters = {}): HarnessPredicate<OporChipTagHarness> {
    return new HarnessPredicate(OporChipTagHarness, options).addOption('text', options.text, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await (await this.textEl()).text()).trim();
  }

  /** The name of the remove button ("Remove …"). */
  async getRemoveLabel(): Promise<string | null> {
    return (await this.removeButton()).getAttribute('aria-label');
  }

  /** Clicks the remove button. */
  async remove(): Promise<void> {
    return (await this.removeButton()).click();
  }
}

/** Test harness for `opor-chip-group`. */
export class OporChipGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-chip-group';

  static with(options: OporChipGroupHarnessFilters = {}): HarnessPredicate<OporChipGroupHarness> {
    return new HarnessPredicate(OporChipGroupHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The filter and action chips, optionally filtered. */
  async getItems(filters: OporChipHarnessFilters = {}): Promise<OporChipHarness[]> {
    return this.locatorForAll(OporChipHarness.with(filters))();
  }

  /** The check chips, optionally filtered (`checked`). */
  async getChecks(filters: OporChipCheckHarnessFilters = {}): Promise<OporChipCheckHarness[]> {
    return this.locatorForAll(OporChipCheckHarness.with(filters))();
  }

  /** The tag chips, optionally filtered. */
  async getTags(filters: OporChipTagHarnessFilters = {}): Promise<OporChipTagHarness[]> {
    return this.locatorForAll(OporChipTagHarness.with(filters))();
  }

  /** The first selected filter chip, or null. */
  async getSelected(): Promise<OporChipHarness | null> {
    return this.locatorForOptional(OporChipHarness.with({ selected: true }))();
  }

  /** Clicks the first chip that matches. */
  async select(filters: OporChipHarnessFilters): Promise<void> {
    const [chip] = await this.getItems(filters);
    if (!chip) throw new Error(`OporChipGroupHarness: no chip matches ${oporDescribeFilters(filters)}`);
    return chip.click();
  }

  /** The group's name: its `label` (written or as aria-label), or null. */
  async getLabel(): Promise<string | null> {
    const host = await this.host();
    const label = await host.getAttribute('aria-label');
    if (label) return label;
    const visible = await this.locatorForOptional('.label')();
    return visible ? (await visible.text()).trim() : null;
  }

  /** The label is written before the chips. */
  async isLabelVisible(): Promise<boolean> {
    return !!(await this.locatorForOptional('.label')());
  }
}
