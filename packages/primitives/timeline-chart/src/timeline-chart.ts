import { Directive, ElementRef, afterNextRender, computed, effect, inject, input } from '@angular/core';
import { oporChartPoint, oporDevWarn, oporValueFormatter, type OporChartFormat, type OporChartPoint } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { type OporBenchmark, oporBenchState } from '@opor/primitives/benchmark';

/** The colour of an event flag: green (something improved), red (something broke), violet (the agent; the default). */
export type OporTimelineTone = 'green' | 'red' | 'violet';

const TONES: readonly OporTimelineTone[] = ['green', 'red', 'violet'];

/**
 * A moment that explains the series (an initiative, a plan change): the `index` of its point, its `label`, its `tone`
 * and `isAction` when the flag opens something (it is then a button and the chart emits `eventClick`).
 */
export interface OporTimelineEvent {
  index: number;
  label: string;
  tone?: OporTimelineTone;
  isAction?: boolean;
}

/**
 * Headless TimelineChart: a series over time with the moments that explain it. No template, no styles.
 *
 * - `label` (required) names the chart; `summary()` reads it with the last value, the range, the trend and the peers'
 *   average. `cp` is the point state (`oporChartPoint`): a point's text adds what happened that day.
 * - `points`, `events` ({@link OporTimelineEvent}), `format` (default the locale's number) and `benchmark` (the peers'
 *   average, its label and group).
 */
@Directive({ selector: '[oporTimelineChartPrimitive]', exportAs: 'oporTimelineChartPrimitive' })
export class OporTimelineChartPrimitive {
  readonly label = input.required<string>();
  readonly points = input.required<readonly OporChartPoint[]>();
  readonly events = input<readonly OporTimelineEvent[]>([]);
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  readonly benchmark = input<Pick<OporBenchmark, 'value' | 'label' | 'group'> | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  readonly langAttribute = this.i18n.langAttribute;

  readonly formatter = oporValueFormatter(this.format);
  private readonly peers = oporBenchState(this.benchmark, this.formatter);
  readonly bench = this.peers.bench;
  readonly benchText = this.peers.benchText;
  readonly summary = computed(() => this.peers.summary(this.label(), this.points()));
  readonly cp = oporChartPoint({
    count: () => this.points().length,
    valueText: (i) => {
      const p = this.points()[i];
      if (!p) return '';
      return this.peers.pointText(p.label, p.value, this.eventsAt(i).map((ev) => ev.label));
    },
    label: () => this.label(),
  });
  readonly hover = computed(() => {
    const i = this.cp.point();
    return i !== null ? (this.points()[i] ?? null) : null;
  });
  /** The note of a point in the hidden table: its events. */
  readonly noteOf = (i: number): string | undefined =>
    this.eventsAt(i)
      .map((ev) => ev.label)
      .join('; ') || undefined;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      const unknown = this.events().find((ev) => ev.tone !== undefined && !TONES.includes(ev.tone));
      if (unknown) oporDevWarn(`A TimelineChart event tone is ${TONES.join(', ')} (got "${unknown.tone}").`, host);
    });
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('A TimelineChart needs a label that names it.', host);
    });
  }

  /** The events at point `index`. */
  eventsAt(index: number): OporTimelineEvent[] {
    return this.events().filter((ev) => ev.index === index);
  }

  /** The tooltip's value line. */
  tip(value: number): string {
    return this.peers.tip(value);
  }
}
