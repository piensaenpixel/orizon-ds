import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { OporChartFocusPrimitive, oporChartScale, oporIsCut, oporResize, oporScaleY } from '@opor/primitives/core';
import { OporTimelineChartPrimitive, type OporTimelineEvent } from '@opor/primitives/timeline-chart';
import { OporBenchmarkRule } from '@opor/ui/benchmark';
import { OporLineArea, OporSeriesTable } from '@opor/ui/chart';
import { OporTooltip } from '@opor/ui/tooltip';

// Over the peers' Info button or a flag the pointer reads that, not a point
const OWN_TARGET = '.opor-benchmark-rule .info, .flag';
/** The least space between two flags in a row, in px. */
const FLAG_GAP = 4;
/** Room above the line's highest point and under its lowest, in px. */
const PLOT_PAD = 8;
/** The space between the flags and the event lines, in px. */
const FLAG_CLEAR = 2;

/**
 * TimelineChart: a series over time with the moments that explain it marked on it (an index added, a plan change).
 *
 * - `label` (required) names the chart: it is an image named by the label and a summary (last value, range, trend and
 *   the peers' average), and a hidden table lists every point with its events. Tab reaches it once; ← → Home End read
 *   point by point with what happened that day; Escape hides the tooltip.
 * - `points` ([{ label, value }]), `events` (`OporTimelineEvent`: `index`, `label`, `tone` green, red or violet, the
 *   default), `format` (default the locale's number), `height` in px (180).
 * - A flag with `isAction` is a button named by its text that emits `eventClick`; any other flag is a plain label. A
 *   flag cut by its width shows its whole text in a tooltip, only while cut.
 * - `hasArea` and `isSmooth` (both true) shape the line, as in MetricCard. `benchmark` draws the peers' dashed line and
 *   its Info button and puts "You X · Peers Y" in the tooltip (the comparison line is the page's: PeerCompare).
 *
 * ```html
 * <opor-timeline-chart label="Response time, last 14 days" [points]="points" [events]="events" (eventClick)="open($event)" />
 * ```
 */
@Component({
  selector: 'opor-timeline-chart',
  imports: [OporChartFocusPrimitive, OporLineArea, OporSeriesTable, OporBenchmarkRule, OporTooltip],
  hostDirectives: [{ directive: OporTimelineChartPrimitive, inputs: ['label', 'points', 'events', 'format', 'benchmark'] }],
  template: `
    <div
      class="plot"
      [attr.data-flag-rows]="flagRows() || null"
      [attr.data-bench]="chart.bench() !== null ? '' : null"
      [style.height.px]="height()"
      (mouseenter)="chart.cp.enter()"
      (mousemove)="move($event)"
      (mouseleave)="chart.cp.leave()"
    >
      @if (chart.cp.slider()) {
        <span class="chart-focus" data-opor-own [oporChartFocus]="chart.cp"></span>
      }
      <svg class="plot-svg" role="img" [attr.aria-label]="chart.summary()" [attr.viewBox]="'0 0 100 ' + height()" preserveAspectRatio="none" width="100%" [attr.height]="height()">
        @for (f of grid; track f) {
          <svg:line class="grid" x1="0" x2="100" [attr.y1]="height() * f" [attr.y2]="height() * f" vector-effect="non-scaling-stroke" />
        }
        <svg:g opor-line-area [pts]="linePts()" [base]="height()" [hasArea]="hasArea()" [isSmooth]="isSmooth()" />
        @for (ev of chart.events(); track $index) {
          <svg:line class="event" [attr.data-tone]="ev.tone || 'violet'" [attr.x1]="x(ev.index)" [attr.x2]="x(ev.index)" [attr.y1]="eventTop()" [attr.y2]="height()" vector-effect="non-scaling-stroke" />
        }
        @if (chart.cp.point() !== null) {
          <svg:line class="cursor" [attr.x1]="x(chart.cp.point()!)" [attr.x2]="x(chart.cp.point()!)" y1="0" [attr.y2]="height()" vector-effect="non-scaling-stroke" />
        }
      </svg>
      @for (ev of chart.events(); track $index; let k = $index) {
        @if (ev.isAction) {
          <button
            #flag
            type="button"
            class="flag"
            [attr.data-tone]="ev.tone || 'violet'"
            [attr.data-flip]="x(ev.index) > 70 ? '' : null"
            [attr.data-row]="rowOf(k) === 2 ? '2' : null"
            [style.left.%]="x(ev.index)"
            [oporTooltip]="cut().has(k) ? ev.label : null"
            oporTooltipVariant="label"
            (click)="eventClick.emit(ev)"
          >{{ ev.label }}</button>
        } @else {
          <span
            #flag
            class="flag"
            [attr.data-tone]="ev.tone || 'violet'"
            [attr.data-flip]="x(ev.index) > 70 ? '' : null"
            [attr.data-row]="rowOf(k) === 2 ? '2' : null"
            [style.left.%]="x(ev.index)"
            [oporTooltip]="cut().has(k) ? ev.label : null"
            oporTooltipVariant="label"
            >{{ ev.label }}</span
          >
        }
      }
      @if (chart.bench() !== null) {
        <opor-benchmark-rule [top]="y(chart.bench()!)" [label]="chart.benchText()" [group]="chart.benchmark()?.group" />
      }
      @if (chart.hover(); as hp) {
        <span class="dot" data-opor-own [style.left.%]="x(chart.cp.point()!)" [style.top.px]="y(hp.value)"></span>
        <div class="chart-tip" data-opor-own aria-hidden="true" [attr.data-flip]="chart.cp.point()! > chart.points().length * 0.6 ? '' : null" [style.left.%]="x(chart.cp.point()!)">
          <span class="tip-label">{{ hp.label }}</span>
          <span class="tip-value">{{ chart.tip(hp.value) }}</span>
          @for (ev of chart.eventsAt(chart.cp.point()!); track $index) {
            <span class="tip-note">{{ ev.label }}</span>
          }
        </div>
      }
    </div>
    <opor-series-table [label]="chart.label()" [points]="chart.points()" [format]="chart.formatter()" [notes]="chart.noteOf" [peers]="chart.benchText()" />
    <div class="axis" data-opor-own aria-hidden="true" [attr.data-bench]="chart.bench() !== null ? '' : null">
      @for (p of chart.points(); track $index; let i = $index) {
        @if (showTick(i)) {
          <span [style.left.%]="x(i)">{{ p.label }}</span>
        }
      }
    </div>
  `,
  styleUrl: './timeline-chart.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-timeline-chart', '[attr.data-opor-label]': 'chart.label()' },
})
export class OporTimelineChart {
  /** The height of the plot in px (180). */
  readonly height = input(180, { transform: (v: unknown) => numberAttribute(v, 180) });
  /** The gradient under the line (default true). */
  readonly hasArea = input(true, { transform: booleanAttribute });
  /** A monotone curve (default true). */
  readonly isSmooth = input(true, { transform: booleanAttribute });
  /** A flag with `isAction` was clicked. */
  readonly eventClick = output<OporTimelineEvent>();

  protected readonly chart = inject(OporTimelineChartPrimitive);
  protected readonly grid = [0.3, 0.55, 0.8];
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly flags = viewChildren<ElementRef<HTMLElement>>('flag');
  /** The flags whose text is cut (ends in …): only those show a tooltip. */
  protected readonly cut = signal<ReadonlySet<number>>(new Set());
  /** The row of each flag (1 or 2), measured so flags do not overlap; every other one until measured. */
  private readonly rows = signal<readonly number[]>([]);
  /** The rows of flags in use: 0 without events, else 1 or 2. The plot starts under them. */
  protected readonly flagRows = computed(() => this.chart.events().reduce((most, _, k) => Math.max(most, this.rowOf(k)), 0));
  /** The bottom of the lowest flag, in px, measured from the flags themselves (their size is a token, not repeated here). */
  private readonly flagsBottom = signal(0);
  /** Where the event lines start: just under the flags. */
  protected readonly eventTop = computed(() => (this.flagsBottom() ? this.flagsBottom() + FLAG_CLEAR : 0));

  private readonly values = computed(() => this.chart.points().map((p) => p.value));
  /** The data and the peers' average, padded by 8% and not forced to zero (`oporChartScale`), so negatives fit. */
  private readonly scale = computed(() => oporChartScale([...this.values(), this.chart.bench()]));
  protected readonly linePts = computed(() => this.chart.points().map((p, i) => [this.x(i), this.y(p.value)] as const));
  private readonly axisStep = computed(() => Math.max(1, Math.ceil(this.chart.points().length / 6)));

  constructor() {
    oporResize(
      // The rows too: once a flag moves row, measure again where the flags end
      () => [this.host, ...this.flags().map((f) => f.nativeElement), this.chart.events(), this.rows()],
      () => {
        const flags = this.flags().map((f) => f.nativeElement);
        const next = new Set<number>();
        flags.forEach((f, k) => oporIsCut(f) && next.add(k));
        const prev = untracked(this.cut);
        if (next.size !== prev.size || [...next].some((k) => !prev.has(k))) this.cut.set(next);
        const rows = this.layoutRows(flags.map((f) => f.getBoundingClientRect()));
        if (rows.join() !== untracked(this.rows).join()) {
          this.rows.set(rows);
          return;
        }
        const bottom = Math.max(0, ...flags.map((f) => f.offsetTop + f.offsetHeight));
        if (bottom !== untracked(this.flagsBottom)) this.flagsBottom.set(bottom);
      },
    );
  }

  protected rowOf(k: number): number {
    return this.rows()[k] ?? (k % 2 === 1 ? 2 : 1);
  }

  /** Each flag in the first row where it does not overlap the one before it, else the second. */
  private layoutRows(boxes: readonly DOMRect[]): number[] {
    if (boxes.every((b) => !b.width)) return [];
    const ends = [-Infinity, -Infinity];
    const order = boxes.map((b, k) => ({ b, k })).sort((a, z) => a.b.left - z.b.left);
    const rows: number[] = [];
    for (const { b, k } of order) {
      const row = b.left > ends[0] ? 0 : b.left > ends[1] ? 1 : ends[0] <= ends[1] ? 0 : 1;
      ends[row] = b.right + FLAG_GAP;
      rows[k] = row + 1;
    }
    return rows;
  }

  /** Every axisStep-th label and the last one; a step label too close to the last one is dropped so they do not overlap. */
  protected showTick(i: number): boolean {
    const last = this.chart.points().length - 1;
    const step = this.axisStep();
    return i === last || (i % step === 0 && last - i >= Math.ceil(step / 2) + (step > 1 ? 1 : 0));
  }

  protected x(i: number): number {
    return (i / Math.max(1, this.chart.points().length - 1)) * 100;
  }

  protected y(v: number): number {
    return oporScaleY(v, this.scale(), this.eventTop() + PLOT_PAD, this.height() - PLOT_PAD);
  }

  protected move(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    if ((event.target as Element | null)?.closest?.(OWN_TARGET)) {
      this.chart.cp.show(null);
      return;
    }
    const r = target.getBoundingClientRect();
    this.chart.cp.show(Math.round(((event.clientX - r.left) / (r.width || 1)) * (this.chart.points().length - 1)));
  }
}
