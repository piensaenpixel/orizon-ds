import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporRadioHarnessFilters extends BaseHarnessFilters {
  /** The label of the option, as a string or a pattern. */
  text?: string | RegExp;
  checked?: boolean;
}

/** Test harness for one option of an `opor-radio-group`. */
export class OporRadioHarness extends ComponentHarness {
  static hostSelector = '.opor-radio';

  private readonly input = this.locatorFor('input[type="radio"]');
  private readonly labelEl = this.locatorFor('.option-label');
  private readonly hintEl = this.locatorForOptional('.option-hint');

  static with(options: OporRadioHarnessFilters = {}): HarnessPredicate<OporRadioHarness> {
    return new HarnessPredicate(OporRadioHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('checked', options.checked, async (harness, checked) => (await harness.isChecked()) === checked);
  }

  /** The option's label. */
  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async getHint(): Promise<string> {
    return (await (await this.hintEl())?.text()) ?? '';
  }

  async isChecked(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('checked');
  }

  async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  /** The `name` the radios of the group share. */
  async getName(): Promise<string> {
    return (await this.input()).getProperty<string>('name');
  }

  /** Checks it with a click on the radio, as a person would. */
  async check(): Promise<void> {
    return (await this.input()).click();
  }

  async focus(): Promise<void> {
    return (await this.input()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.input()).isFocused();
  }
}

export interface OporRadioGroupHarnessFilters extends BaseHarnessFilters {
  /** The question (`label`), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-radio-group`. */
export class OporRadioGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-radio-group';

  private readonly legend = this.locatorForOptional('.legend');

  static with(options: OporRadioGroupHarnessFilters = {}): HarnessPredicate<OporRadioGroupHarness> {
    return new HarnessPredicate(OporRadioGroupHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The question (`label`), shown or for screen readers only. */
  async getLabel(): Promise<string | null> {
    return (await (await this.legend())?.text())?.trim() || null;
  }

  /** The question is shown above the options (`hasVisibleLabel`). */
  async hasVisibleLabel(): Promise<boolean> {
    const legend = await this.legend();
    return !!legend && !(await legend.hasClass('opor-visually-hidden'));
  }

  /** The options, optionally filtered. */
  async getOptions(filters: OporRadioHarnessFilters = {}): Promise<OporRadioHarness[]> {
    return this.locatorForAll(OporRadioHarness.with(filters))();
  }

  /** The checked option, or null. */
  async getSelected(): Promise<OporRadioHarness | null> {
    return this.locatorForOptional(OporRadioHarness.with({ checked: true }))();
  }

  /** Checks the first option that matches. */
  async select(filters: OporRadioHarnessFilters): Promise<void> {
    const [radio] = await this.getOptions(filters);
    if (!radio) throw new Error(`OporRadioGroupHarness: no option matches ${oporDescribeFilters(filters)}`);
    await radio.check();
  }

  /** Every option is disabled (the group's `disabled`, or the form's). */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isRequired(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-required')) === 'true';
  }

  /** The ids in aria-labelledby (its question, a Field's label). */
  async getLabelledBy(): Promise<string[]> {
    return ((await (await this.host()).getAttribute('aria-labelledby')) ?? '').split(' ').filter(Boolean);
  }

  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.host()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }
}
