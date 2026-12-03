import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OPOR_CHART_MESSAGES, oporFormat } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon, oporCssLength } from '@opor/ui/internal';

/**
 * BenchmarkRule: the dashed reference line of a chart at the peers' average (`color.chart.benchmark`, 3:1). HTML over
 * the plot (inside a positioned box), so the dash keeps its size whatever the svg's aspect; a band of the surface either
 * side (`color.chart.halo`) keeps it 3:1 over bars and lines. It takes no pointer events.
 *
 * - `top`: where the line is, in px (a number) or a CSS length ("40%").
 * - `label` ("Peers avg 54% CPU") goes on a small Info button in the gutter at the end of the plot, at the line's
 *   height: hover or focus shows it, with "Compared with <group>" when there is a `group`. The plot gives up that
 *   gutter (`size.chart.gutter`). Without a label (a sparkline) it is only the line: say the value in the chart's name.
 *
 * ```html
 * <div style="position: relative"><opor-benchmark-rule [top]="32" label="Peers avg 42 ms" /></div>
 * ```
 */
@Component({
  selector: 'opor-benchmark-rule',
  imports: [OporIconButton, OporIcon],
  template: `
    <span class="dash" data-opor-own aria-hidden="true"></span>
    @if (label()?.trim()) {
      <button opor-icon-button class="info" size="sm" tooltipSide="start" [label]="label()!" [description]="description()">
        <svg slot="icon" opor-icon name="info"></svg>
      </button>
    }
  `,
  styleUrl: './benchmark-rule.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-benchmark-rule', '[style.top]': 'topCss()' },
})
export class OporBenchmarkRule {
  readonly top = input.required<number | string>();
  readonly label = input<string | null | undefined>(undefined);
  /** Who the peers are: "Compared with <group>" in the Info button's tooltip. */
  readonly group = input<string | null | undefined>(undefined);

  private readonly i18n = inject(OporI18n);
  protected readonly topCss = computed(() => oporCssLength(this.top()));
  protected readonly description = computed(() => {
    const group = this.group()?.trim();
    // The button is already named by the label: the description only adds who the peers are
    return group ? oporFormat(this.i18n.messages()[OPOR_CHART_MESSAGES].comparedWith, { group }) : null;
  });
}
