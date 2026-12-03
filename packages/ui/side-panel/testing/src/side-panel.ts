import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters, type TestElement } from '@angular/cdk/testing';
import type { OporSidePanelSide } from '@opor/ui/side-panel';

export interface OporSidePanelHarnessFilters extends BaseHarnessFilters {
  /** The title, as a string or a pattern (matched while it is open, or inline). */
  title?: string | RegExp;
}

/**
 * Test harness for `opor-side-panel`. It hosts on the component and finds the dialog (the CDK container, at the end
 * of the page) by the component's dialog id; an inline panel is inside the host.
 *
 * No `open()`: a surface opens from the page (`[(isOpen)]`), not from a trigger of its own; open it the way the page
 * does, then read it.
 */
export class OporSidePanelHarness extends ComponentHarness {
  static hostSelector = 'opor-side-panel';

  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: OporSidePanelHarnessFilters = {}): HarnessPredicate<OporSidePanelHarness> {
    return new HarnessPredicate(OporSidePanelHarness, options).addOption('title', options.title, (harness, title) => HarnessPredicate.stringMatches(harness.getTitle(), title));
  }

  /** Drawn in place as a region (`isInline`). */
  async isInline(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-inline')) !== null;
  }

  private async find(selector: string): Promise<TestElement | null> {
    if (await this.isInline()) return this.locatorForOptional(`.surface ${selector}`.trim())();
    const id = await (await this.host()).getAttribute('data-opor-dialog-id');
    return id ? this.documentRoot.locatorForOptional(`#${id} ${selector}`.trim())() : null;
  }

  /** The dialog element (role="dialog"), or null while closed or inline. */
  protected async dialog(): Promise<TestElement | null> {
    if (await this.isInline()) return null;
    const id = await (await this.host()).getAttribute('data-opor-dialog-id');
    return id ? this.documentRoot.locatorForOptional(`#${id}`)() : null;
  }

  /** Open as a dialog, or inline (always shown). */
  async isOpen(): Promise<boolean> {
    return (await this.isInline()) || (await this.dialog()) !== null;
  }

  /** The title, or null. */
  async getTitle(): Promise<string | null> {
    const el = await this.find('.title');
    return (el && (await el.text()).trim()) || null;
  }

  /** The description, or an empty string. */
  async getDescription(): Promise<string> {
    const el = await this.find('.description');
    return el ? (await el.text()).trim() : '';
  }

  /** The text of `[slot=tags]`, or an empty string. */
  async getTagsText(): Promise<string> {
    const el = await this.find('.tags');
    return el ? (await el.text()).trim() : '';
  }

  /** The text of the body, or an empty string. */
  async getBodyText(): Promise<string> {
    const el = await this.find('.body');
    return el ? (await el.text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim() : '';
  }

  /** The side it is docked on. */
  async getSide(): Promise<OporSidePanelSide> {
    return ((await (await this.host()).getAttribute('data-side')) as OporSidePanelSide) ?? 'end';
  }

  async hasClose(): Promise<boolean> {
    return (await this.find('.close')) !== null;
  }

  /** Closes it as the person would: the close button, else Escape. Does nothing while closed or inline. */
  async close(): Promise<void> {
    const button = await this.find('.close');
    if (button) return button.click();
    const dialog = await this.dialog();
    if (dialog) await dialog.sendKeys(TestKey.ESCAPE);
  }
}
