import { OporI18n } from '@opor/primitives/i18n';
import { TestBed } from '@angular/core/testing';
import { type OporChartPoint, oporChartScale, oporLinePath, oporScaleY, oporSeriesSummary, oporSeriesTrend } from './chart';
import { OPOR_CHART_MESSAGES } from './messages';

const points: OporChartPoint[] = [
  { label: 'Nov 1', value: 40 },
  { label: 'Nov 2', value: 44, detail: 'Index added' },
  { label: 'Nov 3', value: 31 },
];

/** The y of a cubic segment at t, from a path's "C x1,y1 x2,y2 x,y" with the previous end point. */
function cubicYs(path: string): number[] {
  const numbers = path.match(/-?\d+(\.\d+)?(e-?\d+)?/g)?.map(Number) ?? [];
  const ys: number[] = [];
  let y0 = numbers[1];
  for (let i = 2; i + 5 < numbers.length; i += 6) {
    const [, y1, , y2, , y3] = numbers.slice(i, i + 6);
    for (let t = 0; t <= 1; t += 0.05) ys.push((1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3 * y3);
    y0 = y3;
  }
  return ys;
}

describe('oporLinePath', () => {
  it('is empty without points and straight with two, or when not smooth', () => {
    expect(oporLinePath([])).toBe('');
    expect(oporLinePath([[0, 10], [100, 20]])).toBe('M0,10 L100,20');
    expect(oporLinePath([[0, 10], [50, 5], [100, 20]], false)).toBe('M0,10 L50,5 L100,20');
  });

  it('draws a monotone curve that never overshoots the data', () => {
    const pts: [number, number][] = [[0, 10], [25, 80], [50, 78], [75, 0], [100, 40]];
    const path = oporLinePath(pts);
    expect(path).toMatch(/^M0,10 C/);
    expect(path.match(/C/g)).toHaveLength(4);
    const ys = cubicYs(path);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.max(...ys)).toBeLessThanOrEqual(80 + 1e-9);
  });

  it('keeps a flat stretch flat', () => {
    const ys = cubicYs(oporLinePath([[0, 20], [50, 20], [100, 20]]));
    expect(ys.every((y) => Math.abs(y - 20) < 1e-9)).toBe(true);
  });
});

describe('oporSeriesTrend and oporSeriesSummary', () => {
  it('reads up, down or flat within a tenth of the range', () => {
    expect(oporSeriesTrend([1, 5, 9])).toBe('up');
    expect(oporSeriesTrend([9, 5, 1])).toBe('down');
    expect(oporSeriesTrend([5, 1, 9, 5.5])).toBe('flat');
    expect(oporSeriesTrend([3])).toBe('flat');
  });

  it('writes the last value, the range and the trend in the language of OporI18n', () => {
    const i18n = TestBed.inject(OporI18n);
    const ms = (v: number) => `${v} ms`;
    expect(oporSeriesSummary(points, i18n.messages()[OPOR_CHART_MESSAGES], ms)).toBe('Last 31 ms (Nov 3). Lowest 31 ms, highest 44 ms. Trending down.');
    expect(oporSeriesSummary([], i18n.messages()[OPOR_CHART_MESSAGES])).toBe('No data');
    i18n.locale.set('es');
    expect(oporSeriesSummary(points, i18n.messages()[OPOR_CHART_MESSAGES])).toBe('Último 31 (Nov 3). Mínimo 31, máximo 44. Tendencia a la baja.');
  });

  describe('oporChartScale', () => {
    it('pads a line by 8% of its spread on each side and never forces zero', () => {
      expect(oporChartScale([950, 1000])).toEqual({ min: 946, max: 1004 });
      const negative = oporChartScale([-10, 30]);
      expect(negative.min).toBeCloseTo(-13.2);
      expect(negative.max).toBeCloseTo(33.2);
      expect(oporChartScale([5, 5])).toEqual({ min: 4.6, max: 5.4 });
      expect(oporChartScale([0, 0])).toEqual({ min: -0.08, max: 0.08 });
      expect(oporChartScale([])).toEqual({ min: 0, max: 1 });
      expect(oporChartScale([2, null, Number.NaN, 4])).toEqual({ min: 1.84, max: 4.16 });
    });

    it('starts bars at zero with no padding', () => {
      expect(oporChartScale([3, 9], { fromZero: true })).toEqual({ min: 0, max: 9 });
      expect(oporChartScale([0, 0], { fromZero: true })).toEqual({ min: 0, max: 1 });
      expect(oporChartScale([-4, 6], { fromZero: true })).toEqual({ min: -4, max: 6 });
    });

    it('oporScaleY maps the min to the bottom and the max to the top', () => {
      const scale = { min: 0, max: 10 };
      expect(oporScaleY(0, scale, 10, 90)).toBe(90);
      expect(oporScaleY(10, scale, 10, 90)).toBe(10);
      expect(oporScaleY(5, scale, 10, 90)).toBe(50);
    });
  });
});
