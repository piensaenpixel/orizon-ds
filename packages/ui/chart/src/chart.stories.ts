import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporBarTrend } from './bar-trend';
import { OporChartLegend, type OporLegendItem } from './chart-legend';
import { OporLineArea } from './line-area';
import { OporSeriesTable } from './series-table';

type Args = { hasArea: boolean; isSmooth: boolean; isDecorative: boolean };

const legend: OporLegendItem[] = [
  { label: 'Acme PROD', series: 1, shape: 'line' },
  { label: 'Acme DWH', series: 2, shape: 'line' },
  { label: 'Peers avg', series: 'benchmark', shape: 'dashed' },
];
const pts = [10, 26, 18, 40, 34, 52, 48].map((v, i) => [(i / 6) * 100, 80 - v] as [number, number]);
const pts2 = [30, 34, 38, 36, 42, 40, 44].map((v, i) => [(i / 6) * 100, 80 - v] as [number, number]);

const meta: Meta<Args> = {
  title: 'Opor UI/Charts/Building blocks',
  component: OporBarTrend,
  decorators: [moduleMetadata({ imports: [OporLineArea, OporSeriesTable, OporChartLegend, OporBarTrend] })],
  parameters: {
    docs: {
      description: {
        component:
          'The pieces of `@opor/ui/chart`. LineArea is the line and gradient of every line chart, on an svg `<g>` (`hasArea`, `isSmooth`). SeriesTable is the hidden table of every point that each chart renders (caption `chart.everyPoint`). ChartLegend tells series apart by label and key shape (square, line, dashed), decorative by default (`isDecorative`). BarTrend is a small count over the last runs, with every value written above its bar; `currentLabel` says which bar is now. Numbers follow the locale unless `format` is given.',
      },
    },
  },
  args: { hasArea: true, isSmooth: true, isDecorative: true },
  render: (args) => ({
    props: { ...args, pts, pts2, legend },
    template: `
      <div style="max-width: 420px">
        <svg viewBox="0 0 100 80" preserveAspectRatio="none" width="100%" height="120" role="img" aria-label="Two series, last 7 days">
          <g opor-line-area [pts]="pts" [base]="80" [hasArea]="hasArea" [isSmooth]="isSmooth" />
          <g opor-line-area [pts]="pts2" [base]="80" [series]="2" [hasArea]="false" [isSmooth]="isSmooth" />
        </svg>
        <opor-chart-legend [items]="legend" [isDecorative]="isDecorative" />
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const LineAreaAndLegend: Story = { name: 'LineArea and ChartLegend' };
export const BarTrend: Story = {
  render: () => ({
    template: `
      <div style="max-width: 420px">
        <opor-bar-trend label="Findings per day" [values]="[4, 6, 3, 9, 7, 5, 12]" [labels]="['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']" unit="findings" currentLabel="Today" />
      </div>`,
  }),
};
export const SeriesTableVisible: Story = {
  name: 'SeriesTable (hidden by default)',
  render: () => ({
    props: { points: [{ label: 'Nov 1', value: 44 }, { label: 'Nov 2', value: 41, detail: 'Index added on ORDERS' }, { label: 'Nov 3', value: 31 }], ms: (v: number) => `${v} ms` },
    template: `
      <p style="margin: 0 0 var(--opor-space-2)">The table is in the page for screen readers; nothing is shown here.</p>
      <opor-series-table label="Response time" [points]="points" [format]="ms" peers="Peers avg 42 ms" />`,
  }),
};
