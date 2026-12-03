import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OPOR_CHART_MESSAGES, oporFormat, oporValueFormatter, type OporChartFormat, type OporChartPoint } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * SeriesTable: every point of a chart in a visually hidden table, so nothing depends on the hover tooltip. MetricCard
 * and TimelineChart render it for you; a chart of your own renders it next to its plot.
 *
 * - `label` names the chart; the caption is `chart.everyPoint` ("Response time, every point"), then `summary` (the
 *   reading, "Busiest hour 14:00") and `peers` ("Peers avg 42 ms"), so the reference line is read too.
 * - `points` ([{ label, value, detail? }]): one row each, with the label, `format(value)` (default the locale's number)
 *   and its note: `notes(i)` when given, else the point's `detail`.
 * - The host is what is hidden: a table ignores a 1px height.
 *
 * ```html
 * <opor-series-table label="Response time" [points]="points" [format]="ms" />
 * ```
 */
@Component({
  selector: 'opor-series-table',
  template: `
    <table>
      <caption [attr.lang]="i18n.langAttribute()">{{ caption() }}</caption>
      <tbody>
        @for (p of points(); track $index; let i = $index) {
          <tr>
            <th scope="row">{{ p.label }}@if (noteOf(i); as n) {, {{ n }}}</th>
            <td>{{ formatter()(p.value) }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styleUrl: './series-table.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-series-table opor-visually-hidden' },
})
export class OporSeriesTable {
  readonly label = input.required<string>();
  readonly points = input.required<readonly OporChartPoint[]>();
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  /** The note of row `i` (what happened then); default the point's `detail`. */
  readonly notes = input<((index: number) => string | null | undefined) | null | undefined>(undefined);
  /** The reading of the chart ("Busiest hour 14:00"), read after the caption. */
  readonly summary = input<string | null | undefined>(undefined);
  /** The reference line's text ("Peers avg 42 ms"), read last in the caption. */
  readonly peers = input<string | null | undefined>(undefined);

  protected readonly i18n = inject(OporI18n);
  protected readonly formatter = oporValueFormatter(this.format);
  protected readonly caption = computed(() => {
    const base = oporFormat(this.i18n.messages()[OPOR_CHART_MESSAGES].everyPoint, { name: this.label() });
    return [base, this.summary()?.trim(), this.peers()?.trim()]
      .filter(Boolean)
      .map((part) => (part as string).replace(/[.!?]$/, ''))
      .join('. ');
  });

  protected noteOf(i: number): string | null | undefined {
    const notes = this.notes();
    return notes ? notes(i) : this.points()[i]?.detail;
  }
}
