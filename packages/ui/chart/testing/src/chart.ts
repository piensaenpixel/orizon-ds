import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';

/** A row of a chart's hidden table: the point's label (with its note) and its written value. */
export interface OporChartRow {
  label: string;
  value: string;
}

/** The keys the keyboard layer of a chart answers to. */
export type OporChartKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'Escape';

const KEYS: Record<OporChartKey, TestKey> = {
  ArrowLeft: TestKey.LEFT_ARROW,
  ArrowRight: TestKey.RIGHT_ARROW,
  ArrowUp: TestKey.UP_ARROW,
  ArrowDown: TestKey.DOWN_ARROW,
  Home: TestKey.HOME,
  End: TestKey.END,
  Escape: TestKey.ESCAPE,
};

/**
 * What every plotted chart's harness shares (MetricCard, TimelineChart, Histogram): the named image, the hidden table,
 * the keyboard layer and the tooltip.
 */
export abstract class OporPlotHarness extends ComponentHarness {
  private readonly image = this.locatorForOptional('[role="img"]');
  private readonly slider = this.locatorForOptional('[role="slider"]');
  private readonly tipEl = this.locatorForOptional('.chart-tip');
  private readonly captionEl = this.locatorForOptional('opor-series-table caption');

  /** The chart's name exactly as given (`label`, or MetricCard's `title`), or null. Filters match on it. */
  async getLabel(): Promise<string | null> {
    return (await (await this.host()).getAttribute('data-opor-label')) || null;
  }

  /** The name of the plot: the chart's name and its summary in words, or null with nothing drawn. */
  async getImageLabel(): Promise<string | null> {
    return (await this.image())?.getAttribute('aria-label') ?? null;
  }

  /** The caption of the hidden table ("Response time, every point. Peers avg 42 ms"), or null. */
  async getTableCaption(): Promise<string | null> {
    const el = await this.captionEl();
    return el ? (await el.text()).trim() : null;
  }

  /** Every row of the hidden table. */
  async getTableRows(): Promise<OporChartRow[]> {
    const heads = await this.locatorForAll('opor-series-table tbody th')();
    const cells = await this.locatorForAll('opor-series-table tbody td')();
    return Promise.all(heads.map(async (h, i) => ({ label: (await h.text()).trim(), value: (await cells[i].text()).trim() })));
  }

  /** Whether the chart has its keyboard layer (it has points). */
  async hasKeyboardLayer(): Promise<boolean> {
    return !!(await this.slider());
  }

  /** Focuses the keyboard layer, which shows the tooltip at the last point read. */
  async focusPlot(): Promise<void> {
    const el = await this.slider();
    if (!el) throw new Error('The chart has no keyboard layer: it has no points.');
    await el.focus();
  }

  /** Presses a key on the keyboard layer. */
  async pressKey(key: OporChartKey): Promise<void> {
    const el = await this.slider();
    if (!el) throw new Error('The chart has no keyboard layer: it has no points.');
    await el.sendKeys(KEYS[key]);
  }

  /** What the keyboard layer says at its point (aria-valuetext), or null. */
  async getValueText(): Promise<string | null> {
    return (await this.slider())?.getAttribute('aria-valuetext') ?? null;
  }

  /** The point the keyboard layer is on, 1-based, or null. */
  async getPointNumber(): Promise<number | null> {
    const now = await (await this.slider())?.getAttribute('aria-valuenow');
    return now ? Number(now) : null;
  }

  /** The tooltip's text, or null while it is hidden. */
  async getTooltipText(): Promise<string | null> {
    if (!(await this.tipEl())) return null;
    const parts = await this.locatorForAll('.chart-tip > *')();
    return (await Promise.all(parts.map((p) => p.text()))).map((t) => t.trim()).join(' ');
  }

  /** Moves the pointer over the plot at a fraction of its width (0 to 1). */
  async hoverAt(fraction: number): Promise<void> {
    const plot = await this.locatorFor('.plot, .bars')();
    const box = await plot.getDimensions();
    await plot.dispatchEvent('mouseenter');
    await plot.dispatchEvent('mousemove', { clientX: box.left + box.width * fraction });
  }

  /** Moves the pointer out of the plot. */
  async leave(): Promise<void> {
    await (await this.locatorFor('.plot, .bars')()).dispatchEvent('mouseleave');
  }
}

export interface OporBarTrendHarnessFilters extends BaseHarnessFilters {
  /** The group's name, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-bar-trend`. */
export class OporBarTrendHarness extends ComponentHarness {
  static hostSelector = 'opor-bar-trend';

  static with(options: OporBarTrendHarnessFilters = {}): HarnessPredicate<OporBarTrendHarness> {
    return new HarnessPredicate(OporBarTrendHarness, options).addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label));
  }

  /** The group's name, or null. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** What each column says, as read: its label, its value and the hidden unit ("Wed: 9 findings, Today"). */
  async getColumns(): Promise<string[]> {
    const values = await this.locatorForAll('.column .value')();
    return Promise.all(values.map(async (v) => (await v.text()).replace(/\s+/g, ' ').trim()));
  }
}

/** Test harness for `opor-chart-legend`. */
export class OporChartLegendHarness extends ComponentHarness {
  static hostSelector = 'opor-chart-legend';

  /** The items' labels. */
  async getItems(): Promise<string[]> {
    const items = await this.locatorForAll('.item')();
    return Promise.all(items.map(async (i) => (await i.text()).trim()));
  }

  /** The shape of each key. */
  async getShapes(): Promise<string[]> {
    const keys = await this.locatorForAll('.key')();
    return Promise.all(keys.map(async (k) => (await k.getAttribute('data-shape')) ?? 'square'));
  }

  /** Hidden from screen readers (`isDecorative`). */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }
}

/** Test harness for `opor-series-table`. */
export class OporSeriesTableHarness extends ComponentHarness {
  static hostSelector = 'opor-series-table';

  async getCaption(): Promise<string> {
    return (await (await this.locatorFor('caption')()).text()).trim();
  }

  /** Every row: its header (label and note) and its value. */
  async getRows(): Promise<OporChartRow[]> {
    const heads = await this.locatorForAll('tbody th')();
    const cells = await this.locatorForAll('tbody td')();
    return Promise.all(heads.map(async (h, i) => ({ label: (await h.text()).trim(), value: (await cells[i].text()).trim() })));
  }
}
