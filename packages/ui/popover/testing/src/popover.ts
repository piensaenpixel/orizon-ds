import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';
import { oporHarnessLabel } from '@opor/ui/internal';

export interface OporPopoverHarnessFilters extends BaseHarnessFilters {
  /** The text of the trigger. */
  triggerText?: string | RegExp;
}

/**
 * Test harness for a Popover, hosted on its trigger (`[oporPopoverTrigger]`): the dialog renders at the end of the
 * page, so it is found by the trigger's `aria-controls` from the document root.
 */
export class OporPopoverHarness extends ComponentHarness {
  static hostSelector = '[data-opor-popover-trigger]';

  protected readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporPopoverHarnessFilters = {}): HarnessPredicate<OporPopoverHarness> {
    return new HarnessPredicate(OporPopoverHarness, options).addOption('triggerText', options.triggerText, async (harness, text) =>
      HarnessPredicate.stringMatches((await harness.host()).text(), text),
    );
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Opens it with a click on the trigger (no-op when it is open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  /** Closes it as the person would: its close button, else Escape in the dialog (no-op when it is closed). */
  async close(): Promise<void> {
    if (!(await this.isOpen())) return;
    const id = await this.panelId();
    const button = await this.documentRoot.locatorForOptional(`#${id} [data-opor-popover-head] button`)();
    if (button) return button.click();
    await this.pressEscape();
  }

  /** Presses Escape on what has focus inside the dialog. */
  async pressEscape(): Promise<void> {
    const id = await this.panelId();
    if (!id) return;
    const target = (await this.documentRoot.locatorForOptional(`#${id} :focus`)()) ?? (await this.documentRoot.locatorFor(`#${id}`)());
    await target.sendKeys(TestKey.ESCAPE);
  }

  /** The title in its head, or null. */
  async getTitle(): Promise<string | null> {
    const id = await this.panelId();
    const title = id ? await this.documentRoot.locatorForOptional(`#${id} .title`)() : null;
    return title ? title.text() : null;
  }

  /** The dialog's aria-label, or null. */
  async getLabel(): Promise<string | null> {
    const id = await this.panelId();
    const panel = id ? await this.documentRoot.locatorForOptional(`#${id}`)() : null;
    return (await panel?.getAttribute('aria-label')) ?? null;
  }

  /** The text of its body (without the head). */
  async getText(): Promise<string> {
    const id = await this.panelId();
    const body = id ? await this.documentRoot.locatorForOptional(`#${id} .body`)() : null;
    return body ? body.text() : '';
  }

  /** Whether focus is inside the open dialog. */
  async hasFocus(): Promise<boolean> {
    const id = await this.panelId();
    return !!id && !!(await this.documentRoot.locatorForOptional(`#${id}:focus, #${id} :focus`)());
  }

  async isTriggerFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /** The name of the open dialog (its aria-label, else its title), or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    const id = await this.panelId();
    return oporHarnessLabel(this.documentRoot, id ? await this.documentRoot.locatorForOptional(`#${id}`)() : null);
  }

  private async panelId(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-controls');
  }
}

export interface OporToggletipHarnessFilters extends BaseHarnessFilters {
  /** The name of its button (its `label`). */
  label?: string | RegExp;
}

/** Test harness for `opor-toggletip`. */
export class OporToggletipHarness extends ComponentHarness {
  static hostSelector = 'opor-toggletip';

  private readonly popover = this.locatorFor(OporPopoverHarness);
  private readonly button = this.locatorFor('button');

  static with(options: OporToggletipHarnessFilters = {}): HarnessPredicate<OporToggletipHarness> {
    return new HarnessPredicate(OporToggletipHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The name of its button. */
  async getLabel(): Promise<string | null> {
    return (await this.button()).getAttribute('aria-label');
  }

  async isOpen(): Promise<boolean> {
    return (await this.popover()).isOpen();
  }

  async open(): Promise<void> {
    return (await this.popover()).open();
  }

  /** Closes it with Escape (it has no close button). */
  async close(): Promise<void> {
    return (await this.popover()).close();
  }

  /** The explanation, while it is open. */
  async getText(): Promise<string> {
    return (await this.popover()).getText();
  }

  async hasFocus(): Promise<boolean> {
    return (await this.popover()).hasFocus();
  }

  async isTriggerFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }

  /** The name of the open popover, or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    return (await this.popover()).getPanelLabel();
  }

  /** @deprecated Use `isTriggerFocused`. */
  async isButtonFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }
}
