import { Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import {
  OPOR_CHART_MESSAGES,
  oporFormat,
  oporLocaleFormat,
  oporValueFormatter,
  oporWarnToneWithoutLabel,
  oporWarnUnknownTone,
  type OporChartFormat,
} from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { type OporBetter, type OporPeerDelta, type OporPeerTone, oporPeerDelta } from './benchmark';

const TONES: readonly OporPeerTone[] = ['green', 'amber', 'neutral'];
import { OPOR_BENCHMARK_MESSAGES } from './messages';

const finite = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/**
 * Headless PeerCompare: how one number compares with its peers' average, in words. No template, no styles.
 *
 * - `value` (yours), `peers` (their average), `better` (lower by default), `format` (writes both; default the locale's
 *   number) and `group` (who the peers are). `unit` ('pct'), `isAbsolute` and `isEmpty` go to `oporPeerDelta`.
 * - `text()` is the line: the verdict in words ("26% better than peers"), or `note` (the page's own wording, neutral
 *   unless `tone`, an `OporPeerTone`, with `toneLabel` saying what its colour means). `toneName()` is its colour:
 *   green better, amber worse, neutral in line.
 * - `said()` is the hidden text after it ("You 31 ms. Peers avg 42 ms. Among 312 databases"), so the numbers are read
 *   too. Consumer text is never re-cased. `youPercent()` and `peersPercent()` place the optional bar.
 */
@Directive({ selector: '[oporPeerComparePrimitive]', exportAs: 'oporPeerComparePrimitive' })
export class OporPeerComparePrimitive {
  readonly value = input<number | null | undefined>(undefined);
  readonly peers = input<number | null | undefined>(undefined);
  readonly better = input<OporBetter>('lower');
  readonly format = input<OporChartFormat | null | undefined>(undefined);
  /** Who the peers are ("312 Oracle 19c databases · 2–4 TB · OLTP"): in a tooltip on the line and read after it. */
  readonly group = input<string | null | undefined>(undefined);
  /** The page's own wording, instead of the computed comparison. Neutral unless `tone`. */
  readonly note = input<string | null | undefined>(undefined);
  /** The colour of a `note`: green, amber or neutral. Say what it means in `toneLabel`. */
  readonly tone = input<OporPeerTone | null | undefined>(undefined);
  /** What a `note`'s colour means ("better than last month"), read after it. */
  readonly toneLabel = input<string | null | undefined>(undefined);
  /** The peers' name (default `chart.peersAvg`, "Peers avg"). */
  readonly label = input<string | null | undefined>(undefined);
  /** The metric is a percentage: the gap is in points. */
  readonly unit = input<'pct' | null | undefined>(undefined);
  /** A small count: the gap is the difference. */
  readonly isAbsolute = input(false, { transform: booleanAttribute });
  /** Your value is not measured yet. */
  readonly isEmpty = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  private readonly locale = oporLocaleFormat();
  /** `lang` for the library's text, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** The format in use: the input, else the locale's number. */
  readonly formatter = oporValueFormatter(this.format);
  readonly delta = computed<OporPeerDelta>(() =>
    oporPeerDelta(this.value(), this.peers(), this.i18n.messages()[OPOR_BENCHMARK_MESSAGES], {
      better: this.better(),
      unit: this.unit() ?? undefined,
      isAbsolute: this.isAbsolute(),
      isEmpty: this.isEmpty(),
      number: (n) => this.locale.number(n),
      lang: this.i18n.lang(),
    }),
  );
  readonly hasValue = computed(() => finite(this.value()) && !this.isEmpty());
  readonly hasPeers = computed(() => finite(this.peers()));
  readonly text = computed(() => this.note()?.trim() || this.delta().text);
  readonly toneName = computed<OporPeerTone>(() => (this.note()?.trim() ? this.tone() || 'neutral' : this.delta().tone));
  /** The words for a note's colour, read after it; null for the computed verdict, which says it. */
  readonly noteToneLabel = computed(() => (this.note()?.trim() && this.toneName() !== 'neutral' ? this.toneLabel()?.trim() || null : null));
  readonly peersLabel = computed(() => this.label()?.trim() || this.i18n.messages()[OPOR_CHART_MESSAGES].peersAvg);
  /** The tooltip on the line, or null without a group. */
  readonly tip = computed(() => {
    const group = this.group()?.trim();
    return group ? oporFormat(this.i18n.messages()[OPOR_BENCHMARK_MESSAGES].peersTip, { group }) : null;
  });
  /** "You 31 ms. Peers avg 42 ms. Among 312 databases": one sentence each, so the peers' label is read as given. */
  readonly said = computed(() => {
    const m = this.i18n.messages();
    const f = this.formatter();
    const group = this.group()?.trim();
    return [
      this.hasValue() && oporFormat(m[OPOR_BENCHMARK_MESSAGES].you, { value: f(this.value() as number) }),
      this.hasPeers() && oporFormat(m[OPOR_CHART_MESSAGES].benchmark, { label: this.peersLabel(), value: f(this.peers() as number) }),
      group && oporFormat(m[OPOR_BENCHMARK_MESSAGES].among, { group }),
    ]
      .filter((p): p is string => !!p)
      .join('. ');
  });

  constructor() {
    oporWarnUnknownTone('A PeerCompare', computed(() => this.tone() ?? 'neutral'), TONES);
    oporWarnToneWithoutLabel('A PeerCompare note', () => (this.note()?.trim() ? this.tone() : null), this.toneLabel);
  }
  private readonly max = computed(() => Math.max(this.hasValue() ? (this.value() as number) : 0, this.hasPeers() ? (this.peers() as number) : 0, 0) * 1.2 || 1);
  /** Where your value ends on the bar, 0 to 100. */
  readonly youPercent = computed(() => (Math.max(0, this.hasValue() ? (this.value() as number) : 0) / this.max()) * 100);
  /** Where the peers' tick is on the bar, 0 to 100. */
  readonly peersPercent = computed(() => (Math.max(0, this.hasPeers() ? (this.peers() as number) : 0) / this.max()) * 100);
}
