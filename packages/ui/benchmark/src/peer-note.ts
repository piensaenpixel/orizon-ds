import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OPOR_CHART_MESSAGES, oporFormat } from '@opor/primitives/core';
import { OPOR_BENCHMARK_MESSAGES } from '@opor/primitives/benchmark';
import { OporI18n } from '@opor/primitives/i18n';

/**
 * PeerNote: who the peers are, in one sentence used everywhere: the dashed swatch and "Peers avg: compared with
 * <group>" ("312 Oracle 19c databases · 2–4 TB · OLTP"). Read by screen readers. Put it under a chart or a KPI row.
 *
 * ```html
 * <opor-peer-note group="312 Oracle 19c databases" />
 * ```
 */
@Component({
  selector: 'opor-peer-note',
  template: `<span class="swatch" data-opor-own aria-hidden="true"></span><span [attr.lang]="i18n.langAttribute()">{{ text() }}</span>`,
  styleUrl: './peer-note.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-peer-note' },
})
export class OporPeerNote {
  readonly group = input.required<string>();
  /** The peers' name (default `chart.peersAvg`, "Peers avg"). */
  readonly label = input<string | null | undefined>(undefined);

  protected readonly i18n = inject(OporI18n);
  protected readonly text = computed(() => {
    const m = this.i18n.messages();
    return oporFormat(m[OPOR_BENCHMARK_MESSAGES].peerNote, { label: this.label()?.trim() || m[OPOR_CHART_MESSAGES].peersAvg, group: this.group() });
  });
}
