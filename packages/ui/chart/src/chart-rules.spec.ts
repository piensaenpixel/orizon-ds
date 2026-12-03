import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compile } from 'sass';

// Rules 6 to 8 of "Accessible charts" (CONVENTIONS.md), checked on the tokens and the compiled styles: lines, bars and
// reference lines reach 3:1 on the card in both themes; marks take system colours under forced colours; nothing
// animates the data.

type Tree = Record<string, unknown>;
const SRC = join(__dirname, '../../../tokens/src');

function merge(into: Tree, from: Tree): Tree {
  for (const [key, value] of Object.entries(from)) {
    if (value && typeof value === 'object' && !('$value' in value)) merge((into[key] ??= {}) as Tree, value as Tree);
    else into[key] = value;
  }
  return into;
}

function load(dir: string): Tree {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .reduce((tree, f) => merge(tree, JSON.parse(readFileSync(join(dir, f), 'utf8'))), {} as Tree);
}

const light = merge(merge({}, load(join(SRC, 'primitive'))), load(join(SRC, 'semantic')));
const dark = merge(JSON.parse(JSON.stringify(light)), load(join(SRC, 'themes/dark')));

function resolve(tree: Tree, path: string): string {
  let node: unknown = tree;
  for (const key of path.split('.')) node = (node as Tree | undefined)?.[key];
  if (node && typeof node === 'object' && !('$value' in node)) node = (node as Tree)['default'];
  let value = (node as { $value?: string } | undefined)?.$value ?? '';
  for (let i = 0; i < 20 && /^\{[^}]+\}$/.test(value); i++) value = resolve(tree, value.slice(1, -1));
  return value;
}

/** [r, g, b, a] of a #hex or rgba() colour. */
function rgba(colour: string): [number, number, number, number] {
  const hex = colour.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).concat(1) as [number, number, number, number];
  }
  const m = colour.match(/^rgba?\(([^)]+)\)$/);
  if (!m) throw new Error(`Not a colour this check reads: ${colour}`);
  const [r, g, b, a = '1'] = m[1].split(',').map((s) => s.trim());
  return [Number(r), Number(g), Number(b), Number(a)];
}

function luminance([r, g, b]: number[]): number {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrast(fg: string, bg: string): number {
  const b = rgba(bg);
  const f = rgba(fg);
  // A translucent mark is read over the surface
  const over = [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const [x, y] = [luminance(over), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const MARKS = [
  'color.chart.series-1',
  'color.chart.neutral-strong',
  'color.chart.current',
  'color.chart.benchmark',
  'color.chart.threshold-warning',
  'color.chart.threshold-error',
  'color.chart.axis',
  'color.chart.track-value',
  'color.status.ok',
  'color.status.warn',
  'color.status.error',
  'color.status.ai',
];

// The compiled CSS of a component's .scss (Jest strips component styles, so they are compiled here)
const UI = join(__dirname, '../..');
const styles = (file: string): string => compile(join(UI, file)).css;
const LINE_AREA = 'chart/src/line-area.scss';
const LEGEND = 'chart/src/chart-legend.scss';
const BAR_TREND = 'chart/src/bar-trend.scss';
const HISTOGRAM = 'histogram/src/histogram.scss';
const TIMELINE = 'timeline-chart/src/timeline-chart.scss';
const METRIC_CARD = 'metric-card/src/metric-card.scss';
const RULE = 'benchmark/src/benchmark-rule.scss';
const KEY = 'benchmark/src/benchmark-key.scss';
const NOTE = 'benchmark/src/peer-note.scss';
const PEER = 'benchmark/src/peer-compare.scss';

describe('Accessible charts: contrast, forced colours and motion', () => {
  it.each(MARKS)('%s reaches 3:1 on the card, in light and dark', (token) => {
    for (const [theme, tree] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      const ratio = contrast(resolve(tree, token), resolve(tree, 'color.card.bg'));
      if (ratio < 3) throw new Error(`${token} is ${ratio.toFixed(2)}:1 on the ${theme} card`);
      expect(ratio).toBeGreaterThanOrEqual(3);
    }
  });

  it('every mark takes a system colour under forced colours', () => {
    for (const file of [LINE_AREA, LEGEND, BAR_TREND, HISTOGRAM, TIMELINE, METRIC_CARD, RULE, KEY, NOTE, PEER]) {
      const css = styles(file);
      expect(css).toContain('forced-colors: active');
      expect(css).toMatch(/CanvasText/);
    }
    for (const file of [LINE_AREA, LEGEND, BAR_TREND, HISTOGRAM, PEER]) expect(styles(file)).toContain('forced-color-adjust: none');
    expect(styles(HISTOGRAM)).toMatch(/Highlight/);
    expect(styles(BAR_TREND)).toMatch(/Highlight/);
  });

  it('the reference line runs on a halo of the surface', () => {
    expect(styles(RULE)).toContain('--opor-color-chart-halo');
    expect(styles(HISTOGRAM)).toContain('--opor-color-chart-halo');
  });

  it('nothing animates the data (so reduced motion has nothing to stop)', () => {
    for (const file of [LINE_AREA, LEGEND, BAR_TREND, HISTOGRAM, TIMELINE, METRIC_CARD, RULE, PEER]) {
      expect(styles(file)).not.toMatch(/\b(transition|animation)\s*:/);
    }
  });
});
