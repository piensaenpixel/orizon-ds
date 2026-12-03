import { ComponentHarness } from '@angular/cdk/testing';
import type { OporToastTone } from '@opor/primitives/toast';

/**
 * Test harness for `opor-toaster`. It reads the toast shown (not the ones playing their exit), in the region the
 * Toaster keeps at the end of `<body>`.
 */
export class OporToasterHarness extends ComponentHarness {
  static hostSelector = 'opor-toaster';

  // The region lives at the end of <body>: the host names it in data-opor-region
  private async find(selector: string) {
    const id = await (await this.host()).getAttribute('data-opor-region');
    return this.documentRootLocatorFactory().locatorForOptional(`#${id} ${selector}`)();
  }
  private readonly toast = () => this.find('.notice[data-opor-toast]:not([data-opor-leaving])');
  private readonly message = () => this.find('.notice[data-opor-toast]:not([data-opor-leaving]) .message');
  private readonly actionButton = () => this.find('.notice[data-opor-toast]:not([data-opor-leaving]) .action');
  private readonly dismissButton = () => this.find('.notice[data-opor-toast]:not([data-opor-leaving]) .dismiss');

  /** A toast is shown. */
  async isShown(): Promise<boolean> {
    return (await this.toast()) !== null;
  }

  /** The message of the toast shown, or null. */
  async getText(): Promise<string | null> {
    const el = await this.message();
    return el ? (await el.text()).trim() : null;
  }

  async getTone(): Promise<OporToastTone | null> {
    const el = await this.toast();
    return el ? ((await el.getAttribute('data-tone')) as OporToastTone) : null;
  }

  /** The label of its action (Undo), or null. */
  async getActionLabel(): Promise<string | null> {
    const el = await this.actionButton();
    return el ? (await el.text()).trim() : null;
  }

  /** It does not time out (it has an action or it is red), so it has a Dismiss button. */
  async isPersistent(): Promise<boolean> {
    const el = await this.toast();
    return !!el && (await el.getAttribute('data-persistent')) !== null;
  }

  async runAction(): Promise<void> {
    const el = await this.actionButton();
    if (!el) throw new Error('The toast shown has no action.');
    await el.click();
  }

  async dismiss(): Promise<void> {
    const el = await this.dismissButton();
    if (!el) throw new Error('The toast shown has no Dismiss button: it times out on its own.');
    await el.click();
  }

  /** An open modal dialog owns the region (`aria-owns`). */
  async isInModal(): Promise<boolean> {
    const id = await (await this.host()).getAttribute('data-opor-region');
    return (await this.documentRootLocatorFactory().locatorForOptional(`#${id}[data-in-modal]`)()) !== null;
  }
}
