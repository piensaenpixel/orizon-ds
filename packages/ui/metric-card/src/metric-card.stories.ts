import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import type { OporChartPoint, OporValueTone } from '@opor/primitives/core';
import { OporMetricCard, type OporMetricCardSize } from './metric-card';

const days = Array.from({ length: 14 }, (_, i) => `Nov ${i + 1}`);
const values = [44, 46, 43, 48, 52, 50, 47, 41, 36, 34, 33, 31, 32, 31];
const points: OporChartPoint[] = days.map((label, i) => ({ label, value: values[i], detail: i === 7 ? 'Index added on ORDERS' : undefined }));
const ms = (v: number) => `${v} ms`;

type Args = {
  title: string;
  value: string;
  delta: string;
  deltaTone: OporValueTone;
  deltaToneLabel: string;
  size: OporMetricCardSize;
  hasArea: boolean;
  isSmooth: boolean;
  hasDetails: boolean;
  hasBenchmark: boolean;
};

const meta: Meta<Args> = {
  title: 'Opor UI/Charts/MetricCard',
  component: OporMetricCard,
  decorators: [moduleMetadata({ imports: [OporMetricCard] })],
  parameters: {
    docs: {
      description: {
        component:
          'A number, its change and a line over time, on a card of its own. The chart is an image named by the title and a summary in words; a hidden table lists every point; Tab reaches the chart once and ← → Home End read it point by point (Escape hides the tooltip). `delta` takes `deltaTone` and `deltaToneLabel`, the meaning in words. `benchmark` adds the peers\' dashed line and a PeerCompare line. `hasDetails` adds "View details: <title>". `size="lg"` is a taller chart.',
      },
    },
  },
  argTypes: {
    deltaTone: { control: 'inline-radio', options: ['neutral', 'green', 'amber', 'red'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
  },
  args: {
    title: 'Response time',
    value: '31 ms',
    delta: '-22%',
    deltaTone: 'green',
    deltaToneLabel: 'better',
    size: 'md',
    hasArea: true,
    isSmooth: true,
    hasDetails: true,
    hasBenchmark: true,
  },
  render: (args) => ({
    props: { ...args, points, ms, benchmark: { value: 42, group: '312 Acme databases' } },
    template: `
      <div style="max-width: 380px">
        <opor-metric-card [title]="title" [value]="value" [delta]="delta" [deltaTone]="deltaTone" [deltaToneLabel]="deltaToneLabel" [points]="points" [format]="ms" [size]="size" [hasArea]="hasArea" [isSmooth]="isSmooth" [benchmark]="hasBenchmark ? benchmark : null" [hasDetails]="hasDetails" />
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const MetricCard: Story = {};
export const States: Story = {
  render: () => ({
    props: { points, ms },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--opor-space-4); max-width: 760px">
        <opor-metric-card title="Waits" value="128" delta="+18%" deltaTone="amber" deltaToneLabel="needs attention" [series]="[90, 96, 101, 99, 110, 118, 128]" />
        <opor-metric-card title="Redo per second" value="—" />
        <opor-metric-card title="CPU" value="61%" [points]="points" [hasArea]="false" />
        <opor-metric-card title="Logons" value="14"><p style="margin: 0; color: var(--opor-color-text-muted)">Your own content replaces the chart.</p></opor-metric-card>
        <opor-metric-card title="Failed jobs" value="3" delta="+2" deltaTone="red" deltaToneLabel="worse" [series]="[0, 1, 0, 1, 3]" [benchmark]="{ value: 1, better: 'lower' }" />
        <opor-metric-card title="Buffer cache hit" value="95%" size="lg" [series]="[91, 92, 94, 93, 95]" [benchmark]="{ value: 92, better: 'higher', unit: 'pct' }" />
      </div>`,
  }),
};
