import { computed, inject, type Signal } from '@angular/core';
import { OPOR_CHART_MESSAGES, oporSeriesSummary, type OporChartFormat, type OporChartPoint } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { type OporBenchmark, oporBenchLabel, oporBenchTip, oporBenchValue, oporPointText } from './benchmark';

/** What a chart with an optional benchmark says about it: see {@link oporBenchState}. */
export interface OporBenchState {
  /** The peers' average to draw, or null. */
  readonly bench: Signal<number | null>;
  /** "Peers avg 42 ms", or null without a benchmark. */
  readonly benchText: Signal<string | null>;
  /** The tooltip's value line: "You 31 ms · Peers 42 ms", or the value alone. */
  tip(value: number): string;
  /** A point's spoken text: "Nov 3: 42 ms, peers 38 ms, Index added". */
  pointText(label: string, value: number, notes?: readonly (string | null | undefined | false)[]): string;
  /** The chart in words: "Response time. Last 31 ms (Nov 3). Lowest 31 ms, highest 44 ms. Trending down. Peers avg 42 ms." */
  summary(label: string, points: readonly OporChartPoint[] | null | undefined): string;
}

/**
 * The benchmark state every plotted chart shares (MetricCard, TimelineChart, Histogram): the peers' value, its line's
 * text, the tooltip line, a point's text and the summary, in the strings of `OporI18n` and written with `format`
 * (`oporValueFormatter`). Call it in an injection context; read inside a `computed` or a template, it follows the
 * language and the inputs.
 */
export function oporBenchState(
  benchmark: () => Pick<OporBenchmark, 'value' | 'label'> | null | undefined,
  format: Signal<OporChartFormat>,
): OporBenchState {
  const i18n = inject(OporI18n);
  const messages = () => i18n.messages()[OPOR_CHART_MESSAGES];
  const bench = computed(() => oporBenchValue(benchmark()));
  const benchText = computed(() => {
    const b = benchmark();
    return b && bench() !== null ? oporBenchLabel(b, messages(), format()) : null;
  });
  return {
    bench,
    benchText,
    tip: (value) => oporBenchTip(value, bench(), messages(), format()),
    pointText: (label, value, notes = []) => oporPointText(label, value, bench(), notes, messages(), format()),
    summary: (label, points) => {
      const b = benchText();
      const words = oporSeriesSummary(points, messages(), format());
      return `${label}. ${words}${/[.!?]$/.test(words) ? '' : '.'}${b ? ` ${b}.` : ''}`;
    },
  };
}
