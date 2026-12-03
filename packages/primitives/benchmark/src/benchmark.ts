import type { OporChartFormat, OporValueTone } from '@opor/primitives/core';
import { oporFormat, oporPlural } from '@opor/primitives/core';
import type { OporMessages } from '@opor/primitives/i18n';

// Peer benchmarks: how a database compares with the average of similar ones ("peers": same version, size and
// workload). Used by MetricCard, TimelineChart, Histogram and PeerCompare.

/** Which way is good for a metric: lower (response time, CPU) or higher (cache hit ratio). */
export type OporBetter = 'lower' | 'higher';

/** What the comparison says: better, worse or in line with the peers. */
export type OporPeerVerdict = 'better' | 'worse' | 'inline';

/**
 * A chart's benchmark: the peers' average (`value`), its `label` (default `chart.peersAvg`, "Peers avg"), which way is
 * `better`, who the peers are (`group`), a `note` that replaces the computed comparison, and the options of
 * `oporPeerDelta` (`unit: 'pct'`, `isAbsolute`, `isEmpty`).
 */
export interface OporBenchmark {
  value: number;
  label?: string;
  better?: OporBetter;
  group?: string;
  note?: string;
  unit?: 'pct';
  isAbsolute?: boolean;
  isEmpty?: boolean;
}

export interface OporPeerDeltaOptions {
  /** Which way is good (default lower). */
  better?: OporBetter;
  /** Within ±tolerance it is "In line with peers" (default 0.03). */
  tolerance?: number;
  /** 'pct': the metric is already a percentage, so the gap is in points. */
  unit?: 'pct';
  /** A small count: the gap is the difference ("2 fewer than peers"). */
  isAbsolute?: boolean;
  /** Your value is missing or not measured yet: "No data to compare yet". */
  isEmpty?: boolean;
  /** Writes the numbers inside the text (default `String`; the components pass the locale's). */
  number?: (value: number) => string;
  /** The language of the strings, for the plural rule (default en). */
  lang?: string;
}

/** The colour of a comparison: green better, amber worse, neutral in line or nothing to compare. */
export type OporPeerTone = Extract<OporValueTone, 'green' | 'amber' | 'neutral'>;

export interface OporPeerDelta {
  verdict: OporPeerVerdict;
  /** 0.18 = 18 %, positive. */
  pct: number;
  /** The difference, positive, in the unit used. */
  gap: number;
  /** green better, amber worse, neutral in line or nothing to compare. */
  tone: OporPeerTone;
  /** The comparison in words: it always says what the colour means. */
  text: string;
}

const toneOf = (verdict: OporPeerVerdict): OporPeerDelta['tone'] => (verdict === 'inline' ? 'neutral' : verdict === 'better' ? 'green' : 'amber');

/**
 * The comparison in numbers and words. The words carry the meaning (better, worse, room to improve), so it never
 * depends on the colour. A whole-number pair under 10, or peers at 0, compares by difference. `messages` is
 * `i18n.messages()[OPOR_BENCHMARK_MESSAGES]`. Pure.
 */
export function oporPeerDelta(
  value: number | null | undefined,
  peers: number | null | undefined,
  messages: OporMessages['benchmark'],
  options: OporPeerDeltaOptions = {},
): OporPeerDelta {
  const { better = 'lower', tolerance = 0.03, unit, isAbsolute, isEmpty, number = String, lang = 'en' } = options;
  const none = (text: string): OporPeerDelta => ({ verdict: 'inline', pct: 0, gap: 0, tone: 'neutral', text });
  if (isEmpty) return none(messages.noDataYet);
  if (typeof value !== 'number' || !Number.isFinite(value) || typeof peers !== 'number' || !Number.isFinite(peers)) return none(messages.noPeerData);
  const diff = value - peers;
  const good = better === 'higher' ? diff > 0 : diff < 0;
  const verdictOf = (inline: boolean): OporPeerVerdict => (inline ? 'inline' : good ? 'better' : 'worse');
  const pct = peers ? Math.abs(diff / peers) : 0;
  if (unit === 'pct') {
    const gap = Math.abs(diff);
    const verdict = verdictOf(gap < 1);
    const n = Math.round(gap);
    const text =
      verdict === 'inline'
        ? messages.inLine
        : verdict === 'better'
          ? oporPlural(n, messages.ptBetterOne, messages.ptBetterOther, lang)
          : oporPlural(n, messages.ptWorseOne, messages.ptWorseOther, lang);
    return { verdict, pct, gap, tone: toneOf(verdict), text };
  }
  const small = Number.isInteger(value) && Number.isInteger(peers) && Math.abs(value) < 10 && Math.abs(peers) < 10;
  if (isAbsolute || small || !peers) {
    const gap = Math.abs(diff);
    const verdict = verdictOf(gap === 0);
    const n = number(Math.round(gap * 10) / 10);
    const more = diff > 0;
    const template =
      verdict === 'better' ? (more ? messages.moreBetter : messages.fewerBetter) : more ? messages.moreWorse : messages.fewerWorse;
    const text = verdict === 'inline' ? messages.same : oporFormat(template, { n });
    return { verdict, pct, gap, tone: toneOf(verdict), text };
  }
  const verdict = verdictOf(pct <= tolerance);
  const n = number(Math.round(pct * 100));
  const text = verdict === 'inline' ? messages.inLine : oporFormat(verdict === 'better' ? messages.pctBetter : messages.pctWorse, { n });
  return { verdict, pct, gap: pct, tone: toneOf(verdict), text };
}

/** The peers' average to draw, or null when there is none (no benchmark, or a value that is not a number). */
export function oporBenchValue(b: Pick<OporBenchmark, 'value'> | null | undefined): number | null {
  return b && typeof b.value === 'number' && Number.isFinite(b.value) ? b.value : null;
}

/**
 * The text of a benchmark reference line: "Peers avg 42 ms". `messages` is `i18n.messages()[OPOR_CHART_MESSAGES]`;
 * the label is the benchmark's own, else `peersAvg`. Pure.
 */
export function oporBenchLabel(b: Pick<OporBenchmark, 'value' | 'label'>, messages: OporMessages['chart'], format: OporChartFormat = String): string {
  return oporFormat(messages.benchmark, { label: b.label?.trim() || messages.peersAvg, value: format(b.value) });
}

/** The value line of a chart tooltip: "You 31 ms · Peers 42 ms" with a benchmark, else the value alone. Pure. */
export function oporBenchTip(value: number, bench: number | null, messages: OporMessages['chart'], format: OporChartFormat = String): string {
  return bench !== null ? oporFormat(messages.youAndPeers, { value: format(value), peers: format(bench) }) : format(value);
}

/** A point's spoken text: "Nov 3: 42 ms, peers 38 ms, Index added". Pure. */
export function oporPointText(
  label: string,
  value: number,
  bench: number | null,
  notes: readonly (string | null | undefined | false)[],
  messages: OporMessages['chart'],
  format: OporChartFormat = String,
): string {
  const parts = [`${label}: ${format(value)}`, bench !== null && oporFormat(messages.peersValue, { value: format(bench) }), ...notes];
  return parts.filter(Boolean).join(', ');
}
