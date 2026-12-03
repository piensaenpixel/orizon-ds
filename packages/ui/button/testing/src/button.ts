import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import type { OporButtonSize, OporButtonVariant } from '@opor/ui/button';

export interface OporButtonHarnessFilters extends BaseHarnessFilters {
  /** The visible label, as a string or a pattern. */
  text?: string | RegExp;
  variant?: OporButtonVariant;
  disabled?: boolean;
}

/** Test harness for `button[opor-button]` and `a[opor-button]`. */
export class OporButtonHarness extends ComponentHarness {
  static hostSelector = 'button[opor-button], a[opor-button]';

  static with(options: OporButtonHarnessFilters = {}): HarnessPredicate<OporButtonHarness> {
    return new HarnessPredicate(OporButtonHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('variant', options.variant, async (harness, variant) => (await harness.getVariant()) === variant)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the button (`TestKey.ENTER`, `' '`…), as a keyboard user would. */
  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The visible label: the text of the host without what the component adds itself (`[data-opor-own]`). */
  async getText(): Promise<string> {
    return (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' });
  }

  /** `disabled` is set: native on a `<button>`, aria-disabled on a link. Independent of `isLoading`. */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  /** `loading` is set: the button works, ignores clicks and stays focusable. */
  async isLoading(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-loading')) !== null;
  }

  /** `true` for `a[opor-button]`. */
  async isLink(): Promise<boolean> {
    return (await (await this.host()).getProperty<string>('tagName')) === 'A';
  }

  async getVariant(): Promise<OporButtonVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporButtonVariant;
  }

  async getSize(): Promise<OporButtonSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporButtonSize;
  }

  async getType(): Promise<string | null> {
    return (await this.host()).getAttribute('type');
  }

  /** The destructive text of ghost and secondary (`isDanger`). */
  async hasDangerText(): Promise<boolean> {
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
