import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporOptionHarnessFilters extends BaseHarnessFilters {
  /** The option's name (its default slot), as a string or a pattern. */
  text?: string | RegExp;
  selected?: boolean;
  disabled?: boolean;
}

export interface OporOptionGroupHarnessFilters extends BaseHarnessFilters {
  /** The group's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `button[opor-option]`, inside a group (a radio) or on its own (a toggle button). */
export class OporOptionHarness extends ComponentHarness {
  static hostSelector = 'button[opor-option]';

  private readonly title = this.locatorFor('.title');
  private readonly description = this.locatorFor('.description');
  private readonly corner = this.locatorFor('.corner');

  static with(options: OporOptionHarnessFilters = {}): HarnessPredicate<OporOptionHarness> {
    return new HarnessPredicate(OporOptionHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the option (`TestKey.RIGHT_ARROW`, `' '`…), as a keyboard user would. */
  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The name: the default slot, without the icon. */
  async getText(): Promise<string> {
    return (await this.title()).text({ exclude: '.slot, .opor-visually-hidden' });
  }

  /** The line under the name (`[slot=description]`), or an empty string. */
  async getDescription(): Promise<string> {
    return (await this.description()).text();
  }

  /** The corner badge (`[slot=corner]`), or an empty string. */
  async getCorner(): Promise<string> {
    return (await this.corner()).text();
  }

  /** Selected: checked in a group, pressed on its own. */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-selected')) !== null;
  }

  /** Disabled by its own `disabled` or by its group. */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  /** `true` inside a group (`role="radio"`), `false` on its own (a toggle button). */
  async isRadio(): Promise<boolean> {
    return (await (await this.host()).getAttribute('role')) === 'radio';
  }

  /** Whether Tab reaches it: in a group only the selected option (or the first enabled one) does. */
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

/** Test harness for `opor-option-group`. */
export class OporOptionGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-option-group';

  static with(options: OporOptionGroupHarnessFilters = {}): HarnessPredicate<OporOptionGroupHarness> {
    return new HarnessPredicate(OporOptionGroupHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The options of the group, optionally filtered. */
  async getOptions(filters: OporOptionHarnessFilters = {}): Promise<OporOptionHarness[]> {
    return this.locatorForAll(OporOptionHarness.with(filters))();
  }

  /** The selected option, or null. */
  async getSelected(): Promise<OporOptionHarness | null> {
    return this.locatorForOptional(OporOptionHarness.with({ selected: true }))();
  }

  /** Clicks the first option that matches. */
  async select(filters: OporOptionHarnessFilters): Promise<void> {
    const [option] = await this.getOptions(filters);
    if (!option) throw new Error(`OporOptionGroupHarness: no option matches ${oporDescribeFilters(filters)}`);
    return option.click();
  }

  /** The group's name: its `label` (aria-label). */

  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }
}
