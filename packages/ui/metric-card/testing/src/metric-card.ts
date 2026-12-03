import { HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporPlotHarness } from '@opor/ui/chart/testing';
import type { OporValueTone } from '@opor/ui/metric-card';

export interface OporMetricCardHarnessFilters extends BaseHarnessFilters {
  /** The card's title, as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-metric-card`. */
export class OporMetricCardHarness extends OporPlotHarness {
  static hostSelector = 'opor-metric-card';

  static with(options: OporMetricCardHarnessFilters = {}): HarnessPredicate<OporMetricCardHarness> {
    return new HarnessPredicate(OporMetricCardHarness, options).addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title));
  }

  async getTitle(): Promise<string> {
    return (await (await this.locatorFor('.title')()).text()).trim();
  }

  /** The figure as shown. */
  async getValue(): Promise<string> {
    return (await (await this.locatorFor('.kpi-value')()).text()).trim();
  }

  /** The delta as read, with its tone label ("-22%, better"), or null. */
  async getDelta(): Promise<string | null> {
    const el = await this.locatorForOptional('.delta')();
    return el ? (await el.text()).trim() : null;
  }

  async getDeltaTone(): Promise<OporValueTone | null> {
    const el = await this.locatorForOptional('.delta')();
    return el ? ((await el.getAttribute('data-tone')) as OporValueTone) : null;
  }

  /** The PeerCompare line's visible text, or null. */
  async getPeerText(): Promise<string | null> {
    const el = await this.locatorForOptional('opor-peer-compare .line')();
    return el ? (await el.text({ exclude: '.opor-visually-hidden' })).trim() : null;
  }

  /** "No data" when there is nothing to draw and no content of your own, else null. */
  async getEmptyText(): Promise<string | null> {
    const el = await this.locatorForOptional('.empty')();
    return el ? (await el.text()).trim() : null;
  }

  /** The "View details" button's name, or null without it. */
  async getDetailsLabel(): Promise<string | null> {
    return (await (await this.locatorForOptional('.more')())?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks "View details". */
  async viewDetails(): Promise<void> {
    await (await this.locatorFor('.more')()).click();
  }
}
