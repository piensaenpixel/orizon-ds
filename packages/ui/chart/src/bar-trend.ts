import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import { oporValueFormatter, type OporChartFormat } from '@opor/primitives/core';

/** The tallest bar, in px: the row of bars is this plus the value above and the label under it. */
const BAR_MAX = 64;
const BAR_MIN = 4;

/**
 * BarTrend: a small bar chart of a count over the last runs; the last bar is the current one. Each bar writes its value
 * above it and its label under it, so everything is in text and the bars are decoration.
 *
 * - `label` (required) names the group ("Findings per day"). `values`, `labels` (under each bar) and `unit`, said
 *   after each value. A column reads its label first, then its value: "Wed: 9 findings".
 * - `format` writes each value (default the locale's number). `currentLabel` ("Today") is said after the last value,
 *   so the darker bar does not say "now" by colour alone.
 *
 * ```html
 * <opor-bar-trend label="Findings per day" [values]="[4, 6, 9]" [labels]="['Mon', 'Tue', 'Wed']" unit="findings" />
 * ```
 */
@Component({
  selector: 'opor-bar-trend',
  template: `
    @for (v of values(); track $index; let i = $index; let last = $last) {
      <span class="column" [attr.data-current]="last ? '' : null">
        <span class="value">@if (labels()?.[i]; as l) {<span class="opor-visually-hidden" data-opor-own>{{ l }}: </span>}{{ formatter()(v) }}@if (unit() || (last && currentLabel())) {<span class="opor-visually-hidden" data-opor-own>{{ unit() ? ' ' + unit() : '' }}{{ last && currentLabel() ? ', ' + currentLabel() : '' }}</span>}</span>
        <span class="bar" data-opor-own aria-hidden="true" [style.height.px]="height(v)"></span>
        @if (labels()?.[i]; as l) {
          <span class="tick" aria-hidden="true">{{ l }}</span>
        }
      </span>
    }
  `,
  styleUrl: './bar-trend.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-bar-trend', role: 'group', '[attr.aria-label]': 'label()' },
})
export class OporBarTrend {
  readonly label = input.required<string>();
  readonly values = input.required<readonly number[]>();
  readonly labels = input<readonly string[] | null | undefined>(undefined);
  readonly unit = input<string | null | undefined>(undefined);
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  /** Said after the last value ("Today"). */
  readonly currentLabel = input<string | null | undefined>(undefined);

  protected readonly formatter = oporValueFormatter(this.format);
  private readonly max = computed(() => Math.max(...this.values(), 1));

  protected height(v: number): number {
    return Math.max(BAR_MIN, (Math.max(0, v) / this.max()) * BAR_MAX);
  }
}
