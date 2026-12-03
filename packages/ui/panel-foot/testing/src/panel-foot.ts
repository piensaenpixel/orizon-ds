import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';

export type OporResultSwapHarnessFilters = BaseHarnessFilters;
export type OporPanelFootHarnessFilters = BaseHarnessFilters;

export interface OporFootFormHarnessFilters extends BaseHarnessFilters {
  /** The form's name (aria-label), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-result-swap`. */
export class OporResultSwapHarness extends ComponentHarness {
  static hostSelector = 'opor-result-swap';

  static with(options: OporResultSwapHarnessFilters = {}): HarnessPredicate<OporResultSwapHarness> {
    return new HarnessPredicate(OporResultSwapHarness, options);
  }

  /** The visible text of what it wraps. */
  async getText(): Promise<string> {
    return (await (await this.host()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  /** The wrapper itself has focus (its content replaced the focused control and has nothing focusable). */
  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `opor-panel-foot`. */
export class OporPanelFootHarness extends ComponentHarness {
  static hostSelector = 'opor-panel-foot';

  private readonly actions = this.locatorFor('.actions');

  static with(options: OporPanelFootHarnessFilters = {}): HarnessPredicate<OporPanelFootHarness> {
    return new HarnessPredicate(OporPanelFootHarness, options);
  }

  /** The text of `[slot=start]`. */
  async getStartText(): Promise<string> {
    const start = await this.locatorForAll(':scope > [slot=start]')();
    const texts = await Promise.all(start.map((el) => el.text()));
    return texts.join(' ').trim();
  }

  /** The text of `[slot=actions]`. */
  async getActionsText(): Promise<string> {
    return (await (await this.actions()).text()).trim();
  }

  /** It swaps its content (`swapKey` is set). */
  async isSwapping(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-swapping')) !== null;
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `form[opor-foot-form]`. */
export class OporFootFormHarness extends ComponentHarness {
  static hostSelector = 'form.opor-foot-form';

  private readonly submitButton = this.locatorFor('.actions button[type="submit"]');
  private readonly cancelButton = this.locatorForOptional('.actions button:not([type="submit"])');

  static with(options: OporFootFormHarnessFilters = {}): HarnessPredicate<OporFootFormHarness> {
    return new HarnessPredicate(OporFootFormHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The form's name (aria-label), or null. */
  async getLabel(): Promise<string | null> {
    return (await (await this.host()).getAttribute('aria-label')) || null;
  }

  async getSubmitText(): Promise<string> {
    return (await (await this.submitButton()).text()).trim();
  }

  /** The text of Cancel, or null when it has none. */
  async getCancelText(): Promise<string | null> {
    const cancel = await this.cancelButton();
    return cancel ? (await cancel.text()).trim() : null;
  }

  async isSubmitDisabled(): Promise<boolean> {
    return (await this.submitButton()).getProperty<boolean>('disabled');
  }

  /** Clicks the submit button, as a person would. */
  async submit(): Promise<void> {
    return (await this.submitButton()).click();
  }

  /** Clicks Cancel. Throws when it has none. */
  async cancel(): Promise<void> {
    const cancel = await this.cancelButton();
    if (!cancel) throw new Error('This FootForm has no Cancel button.');
    return cancel.click();
  }

  /** Presses Escape on the form. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }
}
