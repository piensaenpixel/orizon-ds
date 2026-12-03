import type { OporMessages } from '@opor/primitives/i18n';
import { oporFormat } from './format';

/** One point of a series: its label (the x, "Nov 3"), its value and an optional note (what happened then). */
export interface OporChartPoint {
  label: string;
  value: number;
  detail?: string;
}

/** Writes a value for a tooltip, a hidden table or a summary ("42 ms"). */
export type OporChartFormat = (value: number) => string;

/** Which way a series moves: the last value against the first, flat within a tenth of its range. */
export type OporSeriesTrend = 'up' | 'down' | 'flat';

/**
 * The path of a line through `pts` ([x, y] with x increasing), in the units of the svg. Smooth by default: a monotone
 * cubic (Fritsch–Carlson, as d3's curveMonotoneX), so it never overshoots the data and a peak in the line is a peak in
 * the data. Straight segments with `smooth` false or fewer than three points. Pure.
 */
export function oporLinePath(pts: readonly (readonly [number, number])[], smooth = true): string {
  if (!pts.length) return '';
  if (!smooth || pts.length < 3) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const n = pts.length;
  // Slopes of the segments, then the tangent at each point: 0 at a peak or a valley, else the mean of its two sides
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1));
  const m = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    // Tangents that are too steep would overshoot: scale them back onto the circle of radius 3
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  let path = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = (x1 - x0) / 3;
    path += ` C${x0 + h},${y0 + m[i] * h} ${x1 - h},${y1 - m[i + 1] * h} ${x1},${y1}`;
  }
  return path;
}

/** The trend of a list of values: up or down when the last moves more than a tenth of the range from the first. Pure. */
export function oporSeriesTrend(values: readonly number[]): OporSeriesTrend {
  if (values.length < 2) return 'flat';
  const first = values[0];
  const last = values[values.length - 1];
  const range = Math.max(...values) - Math.min(...values);
  if (Math.abs(last - first) <= range * 0.1) return 'flat';
  return last > first ? 'up' : 'down';
}

/**
 * A series in words, for the name of a chart and screen readers: "Last 42 ms (Nov 3). Lowest 30 ms, highest 58 ms.
 * Trending up." With no points, the `noData` string. `messages` is `i18n.messages()[OPOR_CHART_MESSAGES]`, so it
 * follows the language; `format` writes each value (default `String`). Pure.
 */
export function oporSeriesSummary(
  points: readonly OporChartPoint[] | null | undefined,
  messages: OporMessages['chart'],
  format: OporChartFormat = String,
): string {
  if (!points?.length) return messages.noData;
  const values = points.map((p) => p.value);
  const trend = oporSeriesTrend(values);
  return oporFormat(messages.summary, {
    last: format(values[values.length - 1]),
    label: points[points.length - 1].label,
    low: format(Math.min(...values)),
    high: format(Math.max(...values)),
    trend: trend === 'up' ? messages.trendUp : trend === 'down' ? messages.trendDown : messages.trendFlat,
  });
}

/** The range a plot maps to its height. */
export interface OporChartScale {
  readonly min: number;
  readonly max: number;
}

/**
 * The y range of a plot, from its values and any reference values (a benchmark, a threshold). Pure.
 *
 * - A line (the default) is **not** forced to zero: the range is the data padded by 8% of its spread on each side
 *   (of the value itself when the series is flat, of 1 when it is 0), so a series between 950 and 1000 or a ratio
 *   near 1 keeps its shape and negative values fit.
 * - Bars (`fromZero`) start at zero: the range always holds 0, with no padding (a bar's length is its value).
 *
 * Values that are not finite numbers are left out; with none the range is 0 to 1.
 */
export function oporChartScale(values: readonly (number | null | undefined)[], options: { fromZero?: boolean } = {}): OporChartScale {
  const finite = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (options.fromZero) finite.push(0);
  if (!finite.length) return { min: 0, max: 1 };
  const lo = Math.min(...finite);
  const hi = Math.max(...finite);
  if (options.fromZero) return { min: lo, max: hi > lo ? hi : lo + 1 };
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.08;
  return { min: lo - pad, max: hi + pad };
}

/** Where `value` falls between `bottom` (the scale's min) and `top` (its max), in the plot's units. Pure. */
export function oporScaleY(value: number, scale: OporChartScale, top: number, bottom: number): number {
  return bottom - ((value - scale.min) / (scale.max - scale.min || 1)) * (bottom - top);
}
