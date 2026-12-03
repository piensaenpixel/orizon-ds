import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';

/**
 * BenchmarkKey: the key of the peers' line under a chart or a ranked list: a dashed `color.chart.benchmark` swatch and
 * its text (`label`, or the content). Decorative by default (`isDecorative`: the chart's name already says it);
 * `[isDecorative]="false"` reads it.
 *
 * ```html
 * <opor-benchmark-key label="Peers avg 42 ms" />
 * ```
 */
@Component({
  selector: 'opor-benchmark-key',
  template: `<span class="swatch" data-opor-own aria-hidden="true"></span>{{ label() }}<ng-content />`,
  styleUrl: './benchmark-key.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-benchmark-key', '[attr.aria-hidden]': 'isDecorative() ? "true" : null' },
})
export class OporBenchmarkKey {
  readonly label = input<string | null | undefined>(undefined);
  /** Hidden from screen readers (default): the chart already says it. */
  readonly isDecorative = input(true, { transform: booleanAttribute });
}
