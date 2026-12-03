import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, booleanAttribute, computed, inject, input, output, viewChild } from '@angular/core';
import { OPOR_VALUE_TONES, OporChartFocusPrimitive, oporChartScale, oporScaleY, oporWarnToneWithoutLabel, oporWarnUnknownTone, type OporValueTone } from '@opor/primitives/core';
import { OporMetricCardPrimitive } from '@opor/primitives/metric-card';
import { OporBenchmarkRule, OporPeerCompare } from '@opor/ui/benchmark';
import { OporLineArea, OporSeriesTable } from '@opor/ui/chart';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon, oporHasContent } from '@opor/ui/internal';

/** md: an 80px chart (the default); lg: a 120px one. */
export type OporMetricCardSize = 'md' | 'lg';

const HEIGHT: Record<OporMetricCardSize, number> = { md: 80, lg: 120 };
// Over the peers' Info button the pointer reads the button, not a point
const OWN_TARGET = '.opor-benchmark-rule .info';

/**
 * MetricCard: a number, its change and a line over time, on a card surface of its own (`surface.card`, not an
 * `opor-card`). The number is a KPI figure (`kpi.figure` md).
 *
 * - `title` (required) names the card and its chart; `value` is the figure: a string is shown as it is ("31 ms"), a
 *   number goes through `format`, as in Stat ("1,234.5" in the locale by default).
 * - `delta` ("-22%") with `deltaTone` (`OporValueTone`: green, amber, red, neutral) and `deltaToneLabel`, what the
 *   colour means ("better"), read after it: the colour alone says nothing to a screen reader.
 * - `points` ([{ label, value, detail? }]) or `series` (plain numbers). The chart is an image named by the title and a
 *   summary; every point is in a hidden table; Tab reaches it once and ← → Home End read point by point (Escape
 *   hides the tooltip). Without points: "No data", or your content instead.
 * - `format` writes the values (default the locale's number). `hasArea` and `isSmooth` (both true) shape the line;
 *   `size="lg"` makes the chart taller. The line is not forced to zero: its range is the data (and the peers' average)
 *   padded by 8% (`oporChartScale`), so a series between 950 and 1000 keeps its shape.
 * - `benchmark` (`OporBenchmark`): the peers' dashed line with its Info button, "You X · Peers Y" in the tooltip, and a
 *   PeerCompare line under the value that compares the latest point with it (`note` replaces it).
 * - `hasDetails` adds a "View details" button in the head (`viewDetails`), named "View details: <title>" or
 *   `moreLabel`.
 *
 * ```html
 * <opor-metric-card title="Response time" value="31 ms" delta="-22%" deltaTone="green" deltaToneLabel="better" [points]="points" [format]="ms" />
 * ```
 */
@Component({
  selector: 'opor-metric-card',
  imports: [OporChartFocusPrimitive, OporLineArea, OporSeriesTable, OporBenchmarkRule, OporPeerCompare, OporIconButton, OporIcon],
  hostDirectives: [{ directive: OporMetricCardPrimitive, inputs: ['title', 'points', 'series', 'format', 'benchmark', 'moreLabel'] }],
  template: `
    <div class="head">
      <span class="title">{{ card.title() }}</span>
      @if (hasDetails()) {
        <button opor-icon-button class="more" size="sm" data-opor-own [label]="card.detailsLabel()" (click)="viewDetails.emit()">
          <svg slot="icon" opor-icon name="chevron-right"></svg>
        </button>
      }
    </div>
    <div class="figure-row">
      <span class="kpi-value">{{ shownValue() }}</span>
      @if (delta()) {
        <span class="delta" [attr.data-tone]="deltaTone()"
          >{{ delta() }}@if (deltaToneLabel()?.trim()) {<span class="opor-visually-hidden" data-opor-own>, {{ deltaToneLabel() }}</span>}</span
        >
      }
    </div>
    @if (card.bench() !== null && (card.values().length > 0 || card.benchmark()?.note)) {
      <opor-peer-compare
        class="peer"
        [value]="card.values()[card.values().length - 1]"
        [peers]="card.bench()"
        [better]="card.benchmark()?.better ?? 'lower'"
        [format]="card.formatter()"
        [group]="card.benchmark()?.group"
        [note]="card.benchmark()?.note"
        [label]="card.benchmark()?.label"
        [unit]="card.benchmark()?.unit"
        [isAbsolute]="!!card.benchmark()?.isAbsolute"
        [isEmpty]="!!card.benchmark()?.isEmpty"
      />
    }
    <div
      #plot
      class="plot"
      [attr.data-bench]="card.bench() !== null && card.data() ? '' : null"
      [style.height.px]="height()"
      (mouseenter)="card.cp.enter()"
      (mousemove)="move($event)"
      (mouseleave)="card.cp.leave()"
    >
      @if (card.data(); as pts) {
        @if (card.cp.slider()) {
          <span class="chart-focus" data-opor-own [oporChartFocus]="card.cp"></span>
        }
        <svg class="plot-svg" role="img" [attr.aria-label]="card.summary()" [attr.viewBox]="'0 0 100 ' + height()" preserveAspectRatio="none" width="100%" [attr.height]="height()">
          @for (f of grid; track f) {
            <svg:line class="grid" x1="0" x2="100" [attr.y1]="height() * f" [attr.y2]="height() * f" vector-effect="non-scaling-stroke" />
          }
          <svg:g opor-line-area [pts]="linePts()" [base]="height()" [hasArea]="hasArea()" [isSmooth]="isSmooth()" />
          @if (card.cp.point() !== null) {
            <svg:line class="cursor" [attr.x1]="x(card.cp.point()!)" [attr.x2]="x(card.cp.point()!)" y1="0" [attr.y2]="height()" vector-effect="non-scaling-stroke" />
          }
        </svg>
        @if (card.bench() !== null) {
          <opor-benchmark-rule [top]="y(card.bench()!)" [label]="card.benchText()" [group]="card.benchmark()?.group" />
        }
        <opor-series-table [label]="card.title()" [points]="pts" [format]="card.formatter()" [peers]="card.benchText()" />
        @if (card.hover(); as hp) {
          <span class="dot" data-opor-own [style.left.%]="x(card.cp.point()!)" [style.top.px]="y(hp.value)"></span>
          <div class="chart-tip" data-opor-own aria-hidden="true" [attr.data-flip]="card.cp.point()! > pts.length * 0.6 ? '' : null" [style.left.%]="x(card.cp.point()!)">
            <span class="tip-label">{{ hp.label }}</span>
            <span class="tip-value">{{ card.tip(hp.value) }}</span>
            @if (hp.detail) {
              <span class="tip-note">{{ hp.detail }}</span>
            }
          </div>
        }
      } @else {
        <div class="custom" #custom><ng-content /></div>
        @if (!hasCustom()) {
          <span class="empty" [attr.lang]="card.langAttribute()">{{ card.noData() }}</span>
        }
      }
    </div>
  `,
  styleUrl: './metric-card.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-metric-card',
    '[attr.data-size]': 'size()',
    '[attr.data-opor-label]': 'card.title()',
    // `title` names the card and its chart, not a native tooltip
    '[attr.title]': 'null',
  },
})
export class OporMetricCard {
  readonly value = input<string | number | null | undefined>(undefined);
  readonly delta = input<string | null | undefined>(undefined);
  readonly deltaTone = input<OporValueTone>('neutral');
  /** What the delta's colour means ("better", "needs attention"), read after it. */
  readonly deltaToneLabel = input<string | null | undefined>(undefined);
  readonly size = input<OporMetricCardSize>('md');
  /** The gradient under the line (default true). */
  readonly hasArea = input(true, { transform: booleanAttribute });
  /** A monotone curve (default true). */
  readonly isSmooth = input(true, { transform: booleanAttribute });
  /** Shows the "View details" button in the head. */
  readonly hasDetails = input(false, { transform: booleanAttribute });
  readonly viewDetails = output<void>();

  protected readonly card = inject(OporMetricCardPrimitive);
  protected readonly grid = [0.25, 0.5, 0.75];
  private readonly plot = viewChild.required<ElementRef<HTMLElement>>('plot');
  private readonly custom = viewChild<ElementRef<HTMLElement>>('custom');
  protected readonly hasCustom = oporHasContent(() => this.custom()?.nativeElement);

  protected readonly height = computed(() => HEIGHT[this.size()] ?? HEIGHT.md);
  /** A string as it is, a number through `format`. */
  protected readonly shownValue = computed(() => {
    const v = this.value();
    return typeof v === 'number' ? this.card.formatter()(v) : (v ?? '');
  });
  private readonly scale = computed(() => oporChartScale([...this.card.values(), this.card.bench()]));
  protected readonly linePts = computed(() => (this.card.data() ?? []).map((p, i) => [this.x(i), this.y(p.value)] as const));

  constructor() {
    oporWarnUnknownTone('A MetricCard', this.deltaTone, OPOR_VALUE_TONES, 'deltaTone');
    oporWarnToneWithoutLabel('A MetricCard delta', () => (this.delta()?.trim() ? this.deltaTone() : null), this.deltaToneLabel, 'deltaToneLabel');
  }

  protected x(i: number): number {
    return (i / Math.max(1, (this.card.data()?.length || 1) - 1)) * 100;
  }

  protected y(v: number): number {
    // Room for the hovered point: 10px at the top, 6px at the base
    return oporScaleY(v, this.scale(), 10, this.height() - 6);
  }

  protected move(event: MouseEvent): void {
    const pts = this.card.data();
    if (!pts) return;
    if ((event.target as Element | null)?.closest?.(OWN_TARGET)) {
      this.card.cp.show(null);
      return;
    }
    const r = this.plot().nativeElement.getBoundingClientRect();
    this.card.cp.show(Math.round(((event.clientX - r.left) / (r.width || 1)) * (pts.length - 1)));
  }
}
