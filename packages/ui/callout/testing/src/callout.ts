import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporCalloutLive, OporCalloutSize, OporCalloutTone } from '@opor/ui/callout';

export interface OporCalloutHarnessFilters extends BaseHarnessFilters {
  /** The callout's text (the default slot), as a string or a pattern. */
  text?: string | RegExp;
  tone?: OporCalloutTone;
}

/** Test harness for `opor-callout`. */
export class OporCalloutHarness extends ComponentHarness {
  static hostSelector = 'opor-callout';

  private readonly textEl = this.locatorForOptional('.text');
  private readonly titleEl = this.locatorForOptional('.title');
  private readonly actionsEl = this.locatorForOptional('.actions');
  private readonly dismissButton = this.locatorForOptional('.dismiss');
  private readonly region = this.locatorForOptional('.opor-visually-hidden[role]');

  static with(options: OporCalloutHarnessFilters = {}): HarnessPredicate<OporCalloutHarness> {
    return new HarnessPredicate(OporCalloutHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('tone', options.tone, async (harness, tone) => (await harness.getTone()) === tone);
  }

  /** The text: the default slot, or an empty string while it is hidden. */
  async getText(): Promise<string> {
    const el = await this.textEl();
    return el ? el.text({ exclude: '[data-opor-own], .opor-visually-hidden' }) : '';
  }

  /** The bold first line, or null. */
  async getTitle(): Promise<string | null> {
    const el = await this.titleEl();
    return (el && (await el.text()).trim()) || null;
  }

  /** The text of `[slot=actions]`, or an empty string. */
  async getActionsText(): Promise<string> {
    const el = await this.actionsEl();
    return el ? (await el.text()).trim() : '';
  }

  async getTone(): Promise<OporCalloutTone> {
    return (await (await this.host()).getAttribute('data-tone')) as OporCalloutTone;
  }

  async getSize(): Promise<OporCalloutSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporCalloutSize;
  }

  async isFloating(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-floating')) !== null;
  }

  /** Shown (`isVisible`). A hidden live callout keeps only its region. */
  async isVisible(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-hidden')) === null;
  }

  /** It has a dismiss button. */
  async isDismissible(): Promise<boolean> {
    return (await this.dismissButton()) !== null;
  }

  /** The dismiss button's accessible name, or null without one. */
  async getDismissLabel(): Promise<string | null> {
    const button = await this.dismissButton();
    return button ? button.getAttribute('aria-label') : null;
  }

  /** Presses the dismiss button. */
  async dismiss(): Promise<void> {
    const button = await this.dismissButton();
    if (!button) throw new Error('OporCalloutHarness: the callout is not dismissible');
    return button.click();
  }

  /** The live region's role (`status` or `alert`), or `off` without one. */
  async getLive(): Promise<OporCalloutLive> {
    const region = await this.region();
    return region ? ((await region.getAttribute('role')) as OporCalloutLive) : 'off';
  }

  /** What the live region says now, or an empty string. */
  async getAnnouncement(): Promise<string> {
    const region = await this.region();
    return region ? (await region.text()).trim() : '';
  }
}
