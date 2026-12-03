import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters, type TestElement } from '@angular/cdk/testing';

export interface OporModalHarnessFilters extends BaseHarnessFilters {
  /** The title, as a string or a pattern (matched while it is open, or inline). */
  title?: string | RegExp;
}

/**
 * Test harness for `opor-modal`. It hosts on the component and finds the dialog (the CDK container, at the end of the
 * page) by the component's dialog id.
 *
 * No `open()`: a surface opens from the page (`[(isOpen)]`), not from a trigger of its own; open it the way the page
 * does, then read it.
 */
export class OporModalHarness extends ComponentHarness {
  static hostSelector = 'opor-modal';

  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporModalHarnessFilters = {}): HarnessPredicate<OporModalHarness> {
    return new HarnessPredicate(OporModalHarness, options).addOption('title', options.title, (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title));
  }

  /** The dialog element (role="dialog"), or null while closed. */
  protected async dialog(): Promise<TestElement | null> {
    const id = await (await this.host()).getAttribute('data-opor-dialog-id');
    return id ? this.documentRoot.locatorForOptional(`#${id}`)() : null;
  }

  private async inDialog(selector: string): Promise<TestElement | null> {
    const id = await (await this.host()).getAttribute('data-opor-dialog-id');
    return id ? this.documentRoot.locatorForOptional(`#${id} ${selector}`)() : null;
  }

  async isOpen(): Promise<boolean> {
    return (await this.dialog()) !== null;
  }

  /** The title, or null (closed, or no visible title). */
  async getTitle(): Promise<string | null> {
    const el = await this.inDialog('.title');
    return (el && (await el.text()).trim()) || null;
  }

  /** The description, or an empty string. */
  async getDescription(): Promise<string> {
    const el = await this.inDialog('.description');
    return el ? (await el.text()).trim() : '';
  }

  /** The dialog's aria-label (a Modal with no visible title), or null. */
  async getLabel(): Promise<string | null> {
    return (await (await this.dialog())?.getAttribute('aria-label')) ?? null;
  }

  /** The heading of the settings section shown, or an empty string. */
  async getSectionHeading(): Promise<string> {
    const el = await this.inDialog('.heading');
    return el ? (await el.text()).trim() : '';
  }

  /** It is the settings Modal (it has an `opor-modal-nav`). */
  async isSettings(): Promise<boolean> {
    return (await this.inDialog('.surface[data-settings]')) !== null;
  }

  async hasClose(): Promise<boolean> {
    return (await this.inDialog('.close')) !== null;
  }

  /** Closes it as the person would: the close button, else Escape. Does nothing while closed. */
  async close(): Promise<void> {
    const button = await this.inDialog('.close');
    if (button) return button.click();
    const dialog = await this.dialog();
    if (dialog) await dialog.sendKeys(TestKey.ESCAPE);
  }

  /** The text of the body, or an empty string. */
  async getBodyText(): Promise<string> {
    const el = await this.inDialog('.body');
    return el ? (await el.text({ exclude: '[data-opor-own], .opor-visually-hidden, .heading' })).trim() : '';
  }
}
