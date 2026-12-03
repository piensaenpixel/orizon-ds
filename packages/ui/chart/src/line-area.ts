import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { oporId, oporLinePath } from '@opor/primitives/core';
import type { OporChartSeries } from './chart-legend';

/**
 * LineArea: the line of a line chart and the gradient under it, on an svg `<g>` inside your `<svg>`. Shared by
 * MetricCard and TimelineChart so every line looks the same: a `size.chart.line` round line, smoothed with a monotone
 * curve (`isSmooth`, default true), over a vertical gradient from the line colour at `opacity.chart-area` to transparent
 * (`hasArea`, default true). Decoration: the chart around it is the named image and carries the hidden table.
 *
 * - `pts`: [[x, y]] in the svg's units; `base`: the y of the bottom of the area.
 * - `series` (`OporChartSeries`): 1 (the default), 2, 3, `benchmark` or `soft`, the `color.chart.*` token of that
 *   series (each 3:1 on the surface but `soft`, which is context). The same `series` on a ChartLegend item draws
 *   its key in the same colour.
 *
 * ```html
 * <svg viewBox="0 0 100 80" preserveAspectRatio="none"><g opor-line-area [pts]="pts" [base]="80" /></svg>
 * ```
 */
@Component({
  selector: 'g[opor-line-area]',
  template: `
    @if (pts().length) {
      @if (hasArea()) {
        <svg:defs>
          <svg:linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
            <svg:stop class="stop top" offset="0%" />
            <svg:stop class="stop bottom" offset="100%" />
          </svg:linearGradient>
        </svg:defs>
        <svg:path class="area" [attr.d]="areaPath()" [attr.fill]="'url(#' + gradientId + ')'" />
      }
      <svg:path class="line" [attr.d]="line()" vector-effect="non-scaling-stroke" />
    }
  `,
  styleUrl: './line-area.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-line-area', '[attr.data-series]': 'series()' },
})
export class OporLineArea {
  readonly pts = input.required<readonly (readonly [number, number])[]>();
  readonly base = input.required<number>();
  readonly series = input<OporChartSeries>(1);
  /** The gradient under the line (default true). */
  readonly hasArea = input(true, { transform: booleanAttribute });
  /** A monotone curve (default true); false draws straight segments. */
  readonly isSmooth = input(true, { transform: booleanAttribute });

  protected readonly gradientId = oporId('opor-area');
  protected readonly line = computed(() => oporLinePath(this.pts(), this.isSmooth()));
  protected readonly areaPath = computed(() => {
    const p = this.pts();
    if (!p.length) return '';
    return `${this.line()} L${p[p.length - 1][0]},${this.base()} L${p[0][0]},${this.base()} Z`;
  });
}
