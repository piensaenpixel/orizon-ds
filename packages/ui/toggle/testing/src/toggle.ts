import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporToggleHarnessFilters extends BaseHarnessFilters {
  /** The switch's `label` (aria-label), as a string or a pattern. */
  label?: string | RegExp;
  /** On (`isChecked`) or off. */
  checked?: boolean;
  disabled?: boolean;
}

/** Test harness for `button[opor-toggle]`. */
export class OporToggleHarness extends ComponentHarness {
  static hostSelector = 'button[opor-toggle]';

  static with(options: OporToggleHarnessFilters = {}): HarnessPredicate<OporToggleHarness> {
    return new HarnessPredicate(OporToggleHarness, options)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('checked', options.checked, async (harness, checked) => (await harness.isChecked()) === checked)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  /** Clicks it, as a person would. */
  async toggle(): Promise<void> {
    return (await this.host()).click();
  }

  /** Turns it on, if it is off. */
  async check(): Promise<void> {
    if (!(await this.isChecked())) await this.toggle();
  }

  /** Turns it off, if it is on. */
  async uncheck(): Promise<void> {
    if (await this.isChecked()) await this.toggle();
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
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

  /** Whether Tab reaches it: a disabled-interactive switch stays in the tab order. */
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
