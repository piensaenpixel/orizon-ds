import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, computed, inject, input, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { OporChartFocusPrimitive, oporOptionalNumber, type OporChartPoint } from '@opor/primitives/core';
import { OporHistogramPrimitive, type OporHistogramBucket } from '@opor/primitives/histogram';
import { OporBenchmarkRule } from '@opor/ui/benchmark';
import { OporSeriesTable } from '@opor/ui/chart';

// Over the peers' Info button the pointer reads the button, not a bucket
const OWN_TARGET = '.opor-benchmark-rule .info';

/**
 * Histogram: a count per bucket (rows per hour, values of a column), as vertical bars.
 *
 * - `label` (required) says what it counts ("Rows per hour, last 24 hours"); `summary` adds the reading ("Busiest hour
 *   14:00"). The bars are for the eye: a hidden table lists every bucket with its value and what its colour means.
 * - Colour always comes with words: `tone` colours every bar (blue: data, violet: the agent); a bucket's `tone` one
 *   bar, with its `note` saying why; `threshold` colours the bars at or over its value and they read "over <label>";
 *   `highlight` (an index) draws that bar in `color.chart.current` with the others as context, and `highlightLabel`
 *   ("Now") names it under the bar and in the table. `benchmark` draws the peers' dashed line.
 * - Bars are `color.chart.neutral-strong` (3:1). Hover a bucket, or Tab to the chart and use ← → Home End, for its
 *   value in the tooltip; Escape hides it.
 * - `axisEvery`: each bucket's `axis` text, else its label every n buckets (0 hides the axis). `height` in px (110).
 * - The full plot is an image named by the label, the summary, the threshold, the peers' average and the series in
 *   words (last, lowest, highest, trend). Bars run left to right in every direction, as the axis and the keyboard do.
 * - `size="sm"`: a sparkline for a table cell or a footer: no axis, no tooltip, `width` in px (150), 22px tall. It is
 *   an image named by the label and summary (write the reading in `summary`: "0 rows on Nov 3 and 4").
 *
 * ```html
 * <opor-histogram label="Rows per hour" summary="Busiest hour 03:00" [data]="hours" [highlight]="21" highlightLabel="Now" />
 * ```
 */
@Component({
  selector: 'opor-histogram',
  imports: [OporChartFocusPrimitive, NgTemplateOutlet, OporBenchmarkRule, OporSeriesTable],
  hostDirectives: [
    {
      directive: OporHistogramPrimitive,
      inputs: ['label', 'data', 'summary', 'tone', 'threshold', 'highlight', 'highlightLabel', 'benchmark', 'format', 'size'],
    },
  ],
  template: `
    <ng-template #bars>
      @for (d of hist.rows(); track $index; let i = $index) {
        <span class="slot" [attr.data-point]="i === hist.cp.point() ? '' : null"
          ><span class="bar" [attr.data-tone]="hist.toneOf(d)" [attr.data-on]="i === hist.highlight() ? '' : null" [style.height]="barHeight(d)"></span
        ></span>
      }
      @if (hist.threshold(); as t) {
        <span class="threshold" [attr.data-tone]="t.tone || null" [style.bottom.%]="(t.value / hist.max()) * 100"></span>
      }
    </ng-template>

    @if (hist.isSparkline()) {
      <span class="bars spark" role="img" [attr.aria-label]="hist.caption()" [style.width.px]="width() ?? 150" [style.height.px]="plotHeight()">
        <ng-container *ngTemplateOutlet="bars" />
        @if (hist.bench() !== null) {
          <opor-benchmark-rule [top]="benchTop()" />
        }
      </span>
    } @else {
      <div
        #plot
        class="bars"
        [attr.data-bench]="hist.bench() !== null ? '' : null"
        [attr.data-context]="hist.highlight() !== undefined ? '' : null"
        [style.height.px]="plotHeight()"
        (mouseenter)="hist.cp.enter()"
        (mousemove)="move($event)"
        (mouseleave)="hist.cp.leave()"
      >
        @if (hist.cp.slider()) {
          <span class="chart-focus" data-opor-own [oporChartFocus]="hist.cp"></span>
        }
        <span class="image" role="img" [attr.aria-label]="hist.imageLabel()">
          <ng-container *ngTemplateOutlet="bars" />
        </span>
        @if (hist.bench() !== null) {
          <opor-benchmark-rule [top]="benchTop()" [label]="hist.benchText()" [group]="hist.benchmark()?.group" />
        }
        @if (hist.cp.point() !== null) {
          @let p = hist.cp.point()!;
          @let d = hist.rows()[p];
          <div class="chart-tip" data-opor-own aria-hidden="true" [attr.data-flip]="p > hist.rows().length * 0.6 ? '' : null" [style.left.%]="((p + 0.5) / hist.rows().length) * 100">
            @if (d.tip) {
              <span class="tip-value">{{ d.tip }}</span>
            } @else {
              <span class="tip-label">{{ hist.tipLabel(p) }}</span>
              <span class="tip-value">{{ hist.tip(d.value) }}</span>
              @if (d.note) {
                <span class="tip-note">{{ d.note }}</span>
              }
            }
          </div>
        }
      </div>
      @if (axisEvery() !== 0) {
        <div class="axis" data-opor-own aria-hidden="true" [attr.data-bench]="hist.bench() !== null ? '' : null">
          @for (d of hist.rows(); track $index; let i = $index) {
            <span>{{ hist.axisText(i, axisEvery()) }}</span>
          }
        </div>
      }
      <opor-series-table [label]="hist.label()" [summary]="hist.reading()" [peers]="hist.benchText()" [points]="tableRows()" [format]="hist.formatter()" />
    }
  `,
  styleUrl: './histogram.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-histogram', '[attr.data-size]': 'hist.size()', '[attr.data-opor-label]': 'hist.label()' },
})
export class OporHistogram {
  /** Each bucket's axis text, else its label every n buckets; 0 hides the axis (1). */
  readonly axisEvery = input(1, { transform: (v: unknown) => oporOptionalNumber(v) ?? 1 });
  /** The height of the plot in px (110, or 22 for a sparkline). */
  readonly height = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  /** The width of a sparkline in px (150). */
  readonly width = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });

  protected readonly hist = inject(OporHistogramPrimitive);
  private readonly plot = viewChild<ElementRef<HTMLElement>>('plot');
  protected readonly plotHeight = computed(() => this.height() ?? (this.hist.isSparkline() ? 22 : 110));
  /** The rows of the hidden table: each bucket with what its colour and position mean. */
  protected readonly tableRows = computed<OporChartPoint[]>(() => this.hist.rows().map((d, i) => ({ label: d.label, value: d.value, detail: this.hist.noteOf(i) || undefined })));

  protected readonly benchTop = computed(() => `${(1 - (this.hist.bench() ?? 0) / this.hist.max()) * 100}%`);

  protected barHeight(d: OporHistogramBucket): string {
    if (d.value > 0) return `max(${this.hist.isSparkline() ? 1 : 2}px, ${(d.value / this.hist.max()) * 100}%)`;
    return d.tone ? '2px' : '0';
  }

  protected move(event: MouseEvent): void {
    const plot = this.plot()?.nativeElement;
    if (!plot) return;
    if ((event.target as Element | null)?.closest?.(OWN_TARGET)) {
      this.hist.cp.show(null);
      return;
    }
    const r = plot.getBoundingClientRect();
    this.hist.cp.show(Math.floor(((event.clientX - r.left) / (r.width || 1)) * this.hist.rows().length));
  }
}
