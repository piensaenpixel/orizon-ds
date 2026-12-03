import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import type { OporIconButtonSize } from '@opor/ui/icon-button';

export interface OporIconButtonHarnessFilters extends BaseHarnessFilters {
  /** The label (the accessible name), as a string or a pattern. */
  label?: string | RegExp;
  disabled?: boolean;
}

/** Test harness for `button[opor-icon-button]` and `a[opor-icon-button]`. */
export class OporIconButtonHarness extends ComponentHarness {
  static hostSelector = 'button[opor-icon-button], a[opor-icon-button]';

  private readonly tip = this.documentRootLocatorFactory().locatorForOptional('.opor-tooltip-panel');

  static with(options: OporIconButtonHarnessFilters = {}): HarnessPredicate<OporIconButtonHarness> {
    return new HarnessPredicate(OporIconButtonHarness, options)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The accessible name (aria-label). */
  async getLabel(): Promise<string | null> {
    return (await (await this.host()).getAttribute('aria-label')) || null;
  }

  /** The text linked with aria-describedby (a `description` that says more than the label), or null. */
  async getDescription(): Promise<string | null> {
    const ids = await (await this.host()).getAttribute('aria-describedby');
    if (!ids) return null;
    const texts: string[] = [];
    for (const id of ids.split(' ')) {
      const el = await this.documentRootLocatorFactory().locatorForOptional(`[id="${id}"]`)();
      if (el) texts.push((await el.text()).trim());
    }
    return texts.join(' ') || null;
  }

  /** Focuses it, which shows its tooltip, and returns the tooltip's text (null when it has none). */
  async getTooltipText(): Promise<string | null> {
    await this.focus();
    const tip = await this.tip();
    return tip ? (await tip.text()).trim() : null;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  async isLoading(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-loading')) !== null;
  }

  async getSize(): Promise<OporIconButtonSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporIconButtonSize;
  }

  async isDanger(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-danger')) !== null;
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
