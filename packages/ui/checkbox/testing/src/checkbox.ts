import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporCheckboxHarnessFilters extends BaseHarnessFilters {
  /** Its visible text (the default slot), as a string or a pattern. */
  text?: string | RegExp;
  /** Its `label` (aria-label, when it has no text), as a string or a pattern. */
  label?: string | RegExp;
  /** On (`isChecked`) or off. */
  checked?: boolean;
  disabled?: boolean;
}

/** Test harness for `button[opor-checkbox]`. */
export class OporCheckboxHarness extends ComponentHarness {
  static hostSelector = 'button[opor-checkbox]';

  private readonly text = this.locatorFor('.text');

  static with(options: OporCheckboxHarnessFilters = {}): HarnessPredicate<OporCheckboxHarness> {
    return new HarnessPredicate(OporCheckboxHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('checked', options.checked, async (harness, checked) => (await harness.isChecked()) === checked)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  /** Its visible text (the default slot), or an empty string. */
  async getText(): Promise<string> {
    return (await this.text()).text();
  }

  /** Clicks it, as a person would. */
  async toggle(): Promise<void> {
    return (await this.host()).click();
  }

  /** Ticks it, if it is not ticked. */
  async check(): Promise<void> {
    if (!(await this.isChecked())) await this.toggle();
  }

  /** Unticks it, if it is ticked. */
  async uncheck(): Promise<void> {
    if (await this.isChecked()) await this.toggle();
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  /** Mixed: some but not all of the items it stands for are ticked (`aria-checked="mixed"`). */
  async isIndeterminate(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'mixed';
  }

  /** Its `label` (aria-label), or null when something labels it by id. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getId(): Promise<string> {
    return (await this.host()).getProperty<string>('id');
  }

  /** Disabled: natively, or focusable with aria-disabled ("Coming soon"). */
  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    return (await host.getProperty<boolean>('disabled')) || (await host.getAttribute('aria-disabled')) === 'true';
  }

  /** Whether Tab reaches it: a disabled-interactive checkbox stays in the tab order. */
  async isFocusable(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('disabled'));
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isRequired(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-required')) === 'true';
  }

  /** The ids in aria-describedby (the Field's error and hint, and your own). */
  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.host()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
