import { Directive, computed, inject, input } from '@angular/core';
import { OPOR_CHART_MESSAGES, oporChartPoint, oporFormat, oporValueFormatter, type OporChartFormat, type OporChartPoint } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { type OporBenchmark, oporBenchState } from '@opor/primitives/benchmark';
import { OPOR_METRIC_CARD_MESSAGES } from './messages';

/**
 * Headless MetricCard: a number, its change and a line over time. No template, no styles.
 *
 * - `title` names the card and its chart. The chart is an image named by the title and `summary()` (last value,
 *   lowest, highest, trend, and the peers' average when there is a `benchmark`).
 * - `points` ([{ label, value, detail? }]) or `series` (plain numbers). `data()` is what is drawn, or null for none.
 * - `cp` is the point state of the chart (`oporChartPoint`): the UI renders `[oporChartFocus]="cp"` over the plot and
 *   the tooltip for `cp.point()`.
 * - `format` writes the values (default the locale's number). `detailsLabel()` names the "View details" button
 *   ("View details: Response time"), or `moreLabel`.
 */
@Directive({ selector: '[oporMetricCardPrimitive]', exportAs: 'oporMetricCardPrimitive' })
export class OporMetricCardPrimitive {
  readonly title = input.required<string>();
  readonly points = input<readonly OporChartPoint[] | null | undefined>(undefined);
  readonly series = input<readonly number[] | null | undefined>(undefined);
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  readonly benchmark = input<OporBenchmark | null | undefined>(undefined);
  /** The name of the "View details" button, instead of "View details: {title}". */
  readonly moreLabel = input<string | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  /** `lang` for the library's text, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  readonly formatter = oporValueFormatter(this.format);
  private readonly peers = oporBenchState(this.benchmark, this.formatter);
  /** The points drawn, or null when there are none to draw. */
  readonly data = computed<readonly OporChartPoint[] | null>(() => {
    const p = this.points();
    if (p?.length) return p;
    const s = this.series();
    return s?.length ? s.map((value, i) => ({ label: String(i + 1), value })) : null;
  });
  readonly values = computed(() => this.data()?.map((p) => p.value) ?? []);
  /** The peers' average, or null. */
  readonly bench = this.peers.bench;
  /** "Peers avg 42 ms", or null. */
  readonly benchText = this.peers.benchText;
  /** The chart in words: "Response time. Last 31 ms (Nov 3). Lowest 31 ms, highest 44 ms. Trending down. Peers avg 42 ms." */
  readonly summary = computed(() => this.peers.summary(this.title(), this.data()));
  readonly detailsLabel = computed(() => this.moreLabel()?.trim() || oporFormat(this.i18n.messages()[OPOR_METRIC_CARD_MESSAGES].viewDetails, { title: this.title() }));
  /** The text "No data", for a card with nothing to draw. */
  readonly noData = computed(() => this.i18n.messages()[OPOR_CHART_MESSAGES].noData);

  readonly cp = oporChartPoint({
    count: () => this.data()?.length ?? 0,
    valueText: (i) => {
      const p = this.data()?.[i];
      return p ? this.peers.pointText(p.label, p.value, [p.detail]) : '';
    },
    label: () => this.title(),
  });
  /** The point the tooltip shows, or null. */
  readonly hover = computed(() => {
    const i = this.cp.point();
    return i !== null ? (this.data()?.[i] ?? null) : null;
  });

  /** The tooltip's value line: "You 31 ms · Peers 42 ms", or the value alone. */
  tip(value: number): string {
    return this.peers.tip(value);
  }
}
