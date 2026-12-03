import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporInputSize } from '@opor/ui/input';

export interface OporInputHarnessFilters extends BaseHarnessFilters {
  /** The current value, as a string or a pattern. */
  value?: string | RegExp;
  placeholder?: string | RegExp;
}

/** Test harness for `input[opor-input]` and `textarea[opor-input]`. */
export class OporInputHarness extends ComponentHarness {
  static hostSelector = 'input[opor-input], textarea[opor-input]';

  static with(options: OporInputHarnessFilters = {}): HarnessPredicate<OporInputHarness> {
    return new HarnessPredicate(OporInputHarness, options)
      .addOption('value', options.value, (harness, value) => HarnessPredicate.stringMatches(harness.getValue(), value))
      .addOption('placeholder', options.placeholder, (harness, placeholder) => HarnessPredicate.stringMatches(harness.getPlaceholder(), placeholder));
  }

  async getValue(): Promise<string> {
    return (await this.host()).getProperty<string>('value');
  }

  /** Replaces the value as a person would: clears it, then types (input events reach the form). */
  async setValue(value: string): Promise<void> {
    const host = await this.host();
    await host.clear();
    if (value) await host.sendKeys(value);
    await host.dispatchEvent('change');
  }

  async getPlaceholder(): Promise<string> {
    return (await (await this.host()).getAttribute('placeholder')) ?? '';
  }

  async getId(): Promise<string> {
    return (await this.host()).getProperty<string>('id');
  }

  /** The ids in aria-describedby (the Field's error and hint, and your own). */
  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.host()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('disabled');
  }

  async isReadonly(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('readOnly');
  }

  /** aria-invalid is set (the Field's error, or isInvalid). */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isRequired(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-required')) === 'true';
  }

  async getSize(): Promise<OporInputSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporInputSize;
  }

  async isMono(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-mono')) !== null;
  }

  /** `true` for `textarea[opor-input]`. */
  async isTextarea(): Promise<boolean> {
    return (await (await this.host()).getProperty<string>('tagName')) === 'TEXTAREA';
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
