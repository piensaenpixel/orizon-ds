import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporSearchInputSize } from '@opor/ui/search-input';

export interface OporSearchInputHarnessFilters extends BaseHarnessFilters {
  /** The text typed in it. */
  value?: string | RegExp;
  /** Its accessible name from `label` (aria-label). */
  label?: string | RegExp;
}

/** Test harness for `opor-search-input`. */
export class OporSearchInputHarness extends ComponentHarness {
  static hostSelector = 'opor-search-input';

  private readonly inputEl = this.locatorFor('input');
  private readonly clearButton = this.locatorForOptional('button');

  static with(options: OporSearchInputHarnessFilters = {}): HarnessPredicate<OporSearchInputHarness> {
    return new HarnessPredicate(OporSearchInputHarness, options)
      .addOption('value', options.value, (harness, value) => HarnessPredicate.stringMatches(harness.getValue(), value))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  async getValue(): Promise<string> {
    return (await this.inputEl()).getProperty<string>('value');
  }

  /** Replaces the text with `text`, as typing does (empty: clears it). */
  async search(text: string): Promise<void> {
    const input = await this.inputEl();
    await input.clear();
    if (text) await input.sendKeys(text);
    else await input.dispatchEvent('input');
  }

  /** Empties it with its clear button (no-op when it is empty). */
  async clear(): Promise<void> {
    const button = await this.clearButton();
    if (button) await button.click();
  }

  /** Presses Escape in the field. */
  async pressEscape(): Promise<void> {
    return (await this.inputEl()).sendKeys(TestKey.ESCAPE);
  }

  /** Whether the clear button is shown. */
  async hasClearButton(): Promise<boolean> {
    return !!(await this.clearButton());
  }

  /** Its aria-label (its `label`, or "Search"), or null when something else names it. */
  async getLabel(): Promise<string | null> {
    return (await this.inputEl()).getAttribute('aria-label');
  }

  async getPlaceholder(): Promise<string | null> {
    return (await this.inputEl()).getAttribute('placeholder');
  }

  async getId(): Promise<string> {
    return (await (await this.inputEl()).getAttribute('id')) ?? '';
  }

  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.inputEl()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  async isDisabled(): Promise<boolean> {
    return (await this.inputEl()).getProperty<boolean>('disabled');
  }

  async getSize(): Promise<OporSearchInputSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporSearchInputSize;
  }

  async focus(): Promise<void> {
    return (await this.inputEl()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.inputEl()).isFocused();
  }
}
