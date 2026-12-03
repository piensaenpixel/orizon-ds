import { HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporPlotHarness } from '@opor/ui/chart/testing';

export interface OporHistogramHarnessFilters extends BaseHarnessFilters {
  /** The chart's label, exactly (`getLabel()`), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-histogram`. */
export class OporHistogramHarness extends OporPlotHarness {
  static hostSelector = 'opor-histogram';

  static with(options: OporHistogramHarnessFilters = {}): HarnessPredicate<OporHistogramHarness> {
    return new HarnessPredicate(OporHistogramHarness, options).addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label));
  }

  /** A sparkline (`size="sm"`). */
  async isSparkline(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-size')) === 'sm';
  }

  /** The tone of each bar. */
  async getBarTones(): Promise<string[]> {
    const bars = await this.locatorForAll('.bar')();
    return Promise.all(bars.map(async (b) => (await b.getAttribute('data-tone')) ?? 'neutral'));
  }

  /** The index of the highlighted bar, or -1. */
  async getHighlightIndex(): Promise<number> {
    const bars = await this.locatorForAll('.bar')();
    for (let i = 0; i < bars.length; i++) if ((await bars[i].getAttribute('data-on')) !== null) return i;
    return -1;
  }

  /** The texts under the bars. */
  async getAxisLabels(): Promise<string[]> {
    const ticks = await this.locatorForAll('.axis span')();
    return Promise.all(ticks.map(async (t) => (await t.text()).trim()));
  }
}
