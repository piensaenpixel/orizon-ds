import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporTooltipHarnessFilters extends BaseHarnessFilters {
  /** The visible text of the trigger, as a string or a pattern. */
  triggerText?: string | RegExp;
}

/**
 * Test harness for an element with `[oporTooltip]` (the trigger). The tip itself renders in the CDK overlay, outside
 * the trigger; the harness finds it there.
 */
export class OporTooltipHarness extends ComponentHarness {
  static hostSelector = '[data-opor-tooltip]';

  private readonly panel = this.documentRootLocatorFactory().locatorForOptional('.opor-tooltip-panel');

  static with(options: OporTooltipHarnessFilters = {}): HarnessPredicate<OporTooltipHarness> {
    return new HarnessPredicate(OporTooltipHarness, options).addOption('triggerText', options.triggerText, async (harness, text) =>
      HarnessPredicate.stringMatches((await harness.host()).text(), text),
    );
  }

  /** Shows it as keyboard focus does: at once. */
  async show(): Promise<void> {
    return (await this.host()).focus();
  }

  /** Moves the pointer onto the trigger (it then shows after the hover delay). */
  async hover(): Promise<void> {
    return (await this.host()).hover();
  }

  async hide(): Promise<void> {
    return (await this.host()).blur();
  }

  /** Presses Escape while it is open. */
  async pressEscape(): Promise<void> {
    return (await this.host()).dispatchEvent('keydown', { key: 'Escape' });
  }

  /** The trigger says it is open. */
  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-tooltip-open')) !== null;
  }

  /** The text of the tip on screen, or null when none is. */
  async getTooltipText(): Promise<string | null> {
    const panel = await this.panel();
    return panel ? (await panel.text()).trim() : null;
  }

  /** The text linked with aria-describedby (a description), or null. */
  async getDescription(): Promise<string | null> {
    const host = await this.host();
    const ids = await host.getAttribute('aria-describedby');
    if (!ids) return null;
    const texts: string[] = [];
    for (const id of ids.split(' ')) {
      const el = await this.documentRootLocatorFactory().locatorForOptional(`[id="${id}"]`)();
      if (el) texts.push((await el.text()).trim());
    }
    return texts.join(' ') || null;
  }

  /** The trigger's tabindex (a wrapper of a disabled control gets "0"). */
  async getTabIndex(): Promise<string | null> {
    return (await this.host()).getAttribute('tabindex');
  }
}
