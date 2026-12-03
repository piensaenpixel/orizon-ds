import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporHarnessLabel } from '@opor/ui/internal';

export interface OporAiPromptHarnessFilters extends BaseHarnessFilters {
  /** The text field's accessible name, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-ai-prompt`. */
export class OporAiPromptHarness extends ComponentHarness {
  static hostSelector = 'opor-ai-prompt';

  private readonly field = this.locatorFor('[data-opor-prompt-field]');
  private readonly button = this.locatorForOptional('.send, button[opor-button]');
  private readonly errorEl = this.locatorForOptional('.message');

  static with(options: OporAiPromptHarnessFilters = {}): HarnessPredicate<OporAiPromptHarness> {
    return new HarnessPredicate(OporAiPromptHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The text field's accessible name: its aria-label, the text of what labels it by id, or its `<label for>`. */
  async getLabel(): Promise<string | null> {
    const field = await this.field();
    const named = await oporHarnessLabel(this.documentRootLocatorFactory(), field);
    if (named) return named;
    const id = await field.getProperty<string>('id');
    const label = id ? await this.documentRootLocatorFactory().locatorForOptional(`label[for="${id}"]`)() : null;
    return label ? (await label.text()).trim() || null : null;
  }

  async getValue(): Promise<string> {
    return (await this.field()).getProperty<string>('value');
  }

  /** Types into the field, as a person would (after clearing it). */
  async setValue(text: string): Promise<void> {
    const field = await this.field();
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** Presses Enter in the field (sends when it can). */
  async pressEnter(isShift = false): Promise<void> {
    return (await this.field()).sendKeys(isShift ? { shift: true } : {}, TestKey.ENTER);
  }

  /** Clicks the send button. Throws when there is none (`[hasSubmit]="false"`). */
  async clickSend(): Promise<void> {
    const button = await this.button();
    if (!button) throw new Error('This AiPrompt has no send button.');
    return button.click();
  }

  /** The send button's name, or null when there is none. */
  async getSendLabel(): Promise<string | null> {
    const button = await this.button();
    if (!button) return null;
    return (await button.getAttribute('aria-label')) || (await button.text()).trim() || null;
  }

  /** The send button is off (disabled, or inactive while loading). */
  async isSendDisabled(): Promise<boolean> {
    const button = await this.button();
    if (!button) return true;
    return (await button.getProperty<boolean>('disabled')) || (await button.getAttribute('aria-disabled')) === 'true';
  }

  async isLoading(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-loading')) !== null;
  }

  async isDisabled(): Promise<boolean> {
    return (await this.field()).getProperty<boolean>('disabled');
  }

  /** Several lines (a textarea). */
  async isMultiline(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-multiline')) !== null;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.field()).getAttribute('aria-invalid')) === 'true';
  }

  /** The error shown under the box, or null. */
  async getError(): Promise<string | null> {
    const error = await this.errorEl();
    return error ? (await error.text()).trim() || null : null;
  }

  /** The ids in the field's aria-describedby. */
  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.field()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  async focus(): Promise<void> {
    return (await this.field()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.field()).isFocused();
  }
}
