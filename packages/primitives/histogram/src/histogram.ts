import { Directive, ElementRef, afterNextRender, computed, effect, inject, input } from '@angular/core';
import {
  OPOR_CHART_MESSAGES,
  OPOR_TONES,
  oporChartPoint,
  oporChartScale,
  oporDevWarn,
  oporFormat,
  oporOptionalNumber,
  oporSeriesSummary,
  oporValueFormatter,
  oporWarnUnknownTone,
  type OporChartFormat,
  type OporTone,
} from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { type OporBenchmark, oporBenchState } from '@opor/primitives/benchmark';
import { OPOR_HISTOGRAM_MESSAGES } from './messages';

/** The colour of the bars: neutral (the default), blue (data), violet (the agent), green, amber, red (`OporTone`). */
export type OporHistogramTone = OporTone;
/** md: a chart with an axis and a tooltip; sm: a sparkline for a table cell or a footer. */
export type OporHistogramSize = 'sm' | 'md';

/** Ends a sentence with a full stop unless it already ends in one. */
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);
/** The parts that have text, as sentences; the last one keeps its own ending. */
const join = (parts: readonly (string | null | undefined | false)[]) => {
  const kept = parts.filter((p): p is string => !!p);
  return kept.map((p, i) => (i < kept.length - 1 ? sentence(p) : p)).join(' ');
};

/**
 * One bucket of a Histogram: its `label` (said and shown), `value`, an `axis` text that replaces the label under the
 * bar, a `tip` that replaces the tooltip's text, a `tone` for this bar and a `note` that says why ("no data").
 */
export interface OporHistogramBucket {
  label: string;
  value: number;
  axis?: string;
  tip?: string;
  tone?: Exclude<OporHistogramTone, 'neutral'>;
  note?: string;
}

/**
 * Colours the bars at or over `value` and draws a dashed line; those buckets read ", over <label>" and the caption
 * says "Threshold <label>". Without `label` it is the formatted value ("over 100"). A `tone` needs a `label` that says
 * what the colour means (a dev warning otherwise).
 */
export interface OporHistogramThreshold {
  value: number;
  tone?: 'amber' | 'red';
  label?: string;
}

/**
 * Headless Histogram: a count per bucket. No template, no styles.
 *
 * - `label` (required) says what it counts; `summary` adds the reading ("Busiest hour 14:00"). `caption()` is both,
 *   plus the threshold and the peers' average: the hidden table's caption, and the name of a sparkline (which needs a
 *   `summary`: a dev warning otherwise). `imageLabel()` names the full plot: the caption and the series in words.
 * - `data`: numbers or {@link OporHistogramBucket}s. `threshold`, `highlight` (an index) with `highlightLabel`
 *   ("Now"), `benchmark` and the bucket's own `note` are said in the table (`noteOf`), so colour is never alone.
 * - `cp` is the point state of a full chart (none for `size="sm"`). `format` writes the values (default the locale's).
 *   A bucket's `tip` replaces its value text, in the tooltip and on the keyboard, and is read in the table.
 */
@Directive({ selector: '[oporHistogramPrimitive]', exportAs: 'oporHistogramPrimitive' })
export class OporHistogramPrimitive {
  readonly label = input.required<string>();
  readonly data = input<readonly (number | OporHistogramBucket)[]>([]);
  readonly summary = input<string | null | undefined>(undefined);
  readonly tone = input<OporHistogramTone>('neutral');
  readonly threshold = input<OporHistogramThreshold | null | undefined>(undefined);
  readonly highlight = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  readonly highlightLabel = input<string | null | undefined>(undefined);
  readonly benchmark = input<Pick<OporBenchmark, 'value' | 'label' | 'group'> | null | undefined>(undefined);
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  readonly size = input<OporHistogramSize>('md');

  private readonly i18n = inject(OporI18n);
  readonly langAttribute = this.i18n.langAttribute;

  readonly formatter = oporValueFormatter(this.format);
  private readonly peers = oporBenchState(this.benchmark, this.formatter);
  readonly isSparkline = computed(() => this.size() === 'sm');
  readonly rows = computed<OporHistogramBucket[]>(() => this.data().map((d, i) => (typeof d === 'number' ? { label: String(i + 1), value: d } : d)));
  readonly bench = this.peers.bench;
  readonly benchText = this.peers.benchText;
  /** The top of the scale: bars start at zero (`oporChartScale` with `fromZero`). */
  readonly max = computed(() => oporChartScale([...this.rows().map((d) => d.value), this.threshold()?.value, this.bench()], { fromZero: true }).max);
  /** What the threshold is called: its `label`, else its value written with `format`. */
  readonly thresholdLabel = computed(() => {
    const t = this.threshold();
    return t ? t.label?.trim() || this.formatter()(t.value) : null;
  });
  /** The summary and the threshold: "Busiest hour 14:00. Threshold 12 rows" (the hidden table reads it after its caption). */
  readonly reading = computed(() => {
    const t = this.thresholdLabel();
    return join([this.summary()?.trim(), t && oporFormat(this.i18n.messages()[OPOR_HISTOGRAM_MESSAGES].threshold, { label: t })]);
  });
  /** "Rows per hour. Busiest hour 14:00. Threshold 12 rows. Peers avg 64": one full stop between the parts. */
  readonly caption = computed(() => join([this.label(), this.reading(), this.benchText()]));
  /** The name of the full plot (an image): the caption, then the series in words (last, lowest, highest, trend). */
  readonly imageLabel = computed(() => {
    const words = oporSeriesSummary(this.rows(), this.i18n.messages()[OPOR_CHART_MESSAGES], this.formatter());
    return `${sentence(this.caption())} ${words}`;
  });
  readonly cp = oporChartPoint({
    count: () => (this.isSparkline() ? 0 : this.rows().length),
    valueText: (i) => {
      const d = this.rows()[i];
      if (!d) return '';
      return d.tip?.trim() ? `${this.tipLabel(i)}: ${d.tip.trim()}` : this.peers.pointText(this.tipLabel(i), d.value, [d.note]);
    },
    label: () => this.label(),
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    oporWarnUnknownTone('A Histogram', this.tone, OPOR_TONES);
    effect(() => {
      const t = this.threshold();
      if (t?.tone && !t.label?.trim()) oporDevWarn('A Histogram threshold with a tone needs a label that says what the colour means.', host);
    });
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('A Histogram needs a label that says what it counts.', host);
      if (this.isSparkline() && !this.summary()?.trim()) {
        oporDevWarn('A Histogram with size="sm" is named only by its label and summary: write the reading in summary.', host);
      }
    });
  }

  /** At or over the threshold. */
  isOver(d: OporHistogramBucket): boolean {
    const t = this.threshold();
    return !!t && d.value >= t.value;
  }

  /** The tone a bar is drawn in: its own, else the threshold's when over it, else the chart's. */
  toneOf(d: OporHistogramBucket): OporHistogramTone {
    return d.tone || (this.isOver(d) ? (this.threshold()?.tone ?? this.tone()) : this.tone());
  }

  /** What the hidden table adds after a bucket's label: the highlight's label ("Now"), its tip, its note, "over 12 rows". */
  noteOf(i: number): string {
    const d = this.rows()[i];
    if (!d) return '';
    const t = this.thresholdLabel();
    const hl = this.highlightLabel()?.trim();
    return [
      i === this.highlight() && hl,
      d.tip?.trim(),
      d.note,
      !d.tone && this.isOver(d) && t && oporFormat(this.i18n.messages()[OPOR_HISTOGRAM_MESSAGES].over, { label: t }),
    ]
      .filter(Boolean)
      .join(', ');
  }

  /** The text under a bar: the highlight's label, the bucket's `axis`, else its label every `every` buckets. */
  axisText(i: number, every: number): string {
    const d = this.rows()[i];
    const hl = this.highlightLabel()?.trim();
    if (i === this.highlight() && hl) return hl;
    if (d?.axis !== undefined) return d.axis;
    return every && i % every === 0 ? (d?.label ?? '') : '';
  }

  /** The first line of the tooltip: "14:00 · Now". */
  tipLabel(i: number): string {
    const d = this.rows()[i];
    const hl = this.highlightLabel()?.trim();
    return `${d?.label ?? ''}${i === this.highlight() && hl ? ` · ${hl}` : ''}`;
  }

  /** The tooltip's value line. */
  tip(value: number): string {
    return this.peers.tip(value);
  }
}
