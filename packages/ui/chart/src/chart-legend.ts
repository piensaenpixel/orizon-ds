import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';

/** How a legend key is drawn: a square (bars, areas), a line (a series line) or a dashed line (a reference line). */
export type OporLegendShape = 'square' | 'line' | 'dashed';

/**
 * A chart series, which picks its `color.chart.*` token: 1 (`series-1`, the default), 2, 3, `benchmark` (the peers'
 * line) or `soft` (context, as BarTrend's earlier bars). LineArea and ChartLegend take the same names.
 */
export type OporChartSeries = 1 | 2 | 3 | 'benchmark' | 'soft';

/** A ChartLegend item: its label, its series (1 by default) and its shape (square by default). */
export interface OporLegendItem {
  label: string;
  series?: OporChartSeries;
  shape?: OporLegendShape;
}

/**
 * ChartLegend: the key of a chart with several series. Series are told apart by the label and the key's shape, not only
 * by hue. Decorative by default (`isDecorative`: hidden from screen readers, because the chart's summary and its table
 * already name every series); `[isDecorative]="false"` when nothing else names them: it is then a list.
 *
 * ```html
 * <opor-chart-legend [items]="[{ label: 'You', shape: 'line' }, { label: 'Peers avg', series: 'benchmark', shape: 'dashed' }]" />
 * ```
 */
@Component({
  selector: 'opor-chart-legend',
  template: `
    @for (it of items(); track $index) {
      <span class="item" [attr.role]="isDecorative() ? null : 'listitem'"
        ><span class="key" data-opor-own aria-hidden="true" [attr.data-shape]="it.shape || 'square'" [attr.data-series]="it.series ?? 1"></span>{{ it.label }}</span
      >
    }
  `,
  styleUrl: './chart-legend.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-chart-legend',
    '[attr.aria-hidden]': 'isDecorative() ? "true" : null',
    '[attr.role]': 'isDecorative() ? null : "list"',
  },
})
export class OporChartLegend {
  readonly items = input<readonly OporLegendItem[]>([]);
  /** Hidden from screen readers (default): the chart already names its series. */
  readonly isDecorative = input(true, { transform: booleanAttribute });
}
