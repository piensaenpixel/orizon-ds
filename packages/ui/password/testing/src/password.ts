import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporPasswordSize } from '@opor/ui/password';

export interface OporPasswordHarnessFilters extends BaseHarnessFilters {
  /** Its `label` (aria-label on the input, outside a Field), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-password`. */
export class OporPasswordHarness extends ComponentHarness {
  static hostSelector = 'opor-password';

  private readonly input = this.locatorFor('input');
  private readonly toggle = this.locatorFor('button');

  static with(options: OporPasswordHarnessFilters = {}): HarnessPredicate<OporPasswordHarness> {
    return new HarnessPredicate(OporPasswordHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  async getValue(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /** Replaces the value as a person would: clears it, then types. */
  async setValue(value: string): Promise<void> {
    const input = await this.input();
    await input.clear();
    if (value) await input.sendKeys(value);
  }

  /** Its `label` (aria-label on the input), or null when a Field labels it. */
  async getLabel(): Promise<string | null> {
    return (await this.input()).getAttribute('aria-label');
  }

  /** The input's id (a Field's label points at it). */
  async getId(): Promise<string> {
    return (await this.input()).getProperty<string>('id');
  }

  /** Clicks the Show password toggle. */
  async toggleShown(): Promise<void> {
    return (await this.toggle()).click();
  }

  /** The typed text is visible (the toggle is pressed). */
  async isShown(): Promise<boolean> {
    return (await (await this.toggle()).getAttribute('aria-pressed')) === 'true';
  }

  /** The toggle's accessible name ("Show password"). */
  async getToggleLabel(): Promise<string> {
    return (await (await this.toggle()).getAttribute('aria-label')) ?? '';
  }

  async getAutocomplete(): Promise<string | null> {
    return (await this.input()).getAttribute('autocomplete');
  }

  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.input()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  async isRequired(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-required')) === 'true';
  }

  async getSize(): Promise<OporPasswordSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporPasswordSize;
  }

  async focus(): Promise<void> {
    return (await this.input()).focus();
  }

  async blur(): Promise<void> {
    return (await this.input()).blur();
  }

  async isFocused(): Promise<boolean> {
    return (await this.input()).isFocused();
  }
}
