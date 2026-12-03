import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import type { OporChartPoint } from '@opor/primitives/core';
import type { OporTimelineEvent } from '@opor/primitives/timeline-chart';
import { OporTimelineChart } from './timeline-chart';

const days = Array.from({ length: 14 }, (_, i) => `Nov ${i + 1}`);
const values = [44, 46, 43, 48, 52, 50, 47, 41, 36, 34, 33, 31, 32, 31];
const points: OporChartPoint[] = days.map((label, i) => ({ label, value: values[i] }));
const events: OporTimelineEvent[] = [
  { index: 4, label: 'Plan change on ORDERS_BY_DAY', tone: 'red' },
  { index: 7, label: 'Index added on ORDERS', tone: 'green', isAction: true },
  { index: 12, label: 'Agent tuned the statistics job', isAction: true },
];

type Args = { label: string; height: number; hasArea: boolean; isSmooth: boolean; hasBenchmark: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Charts/TimelineChart',
  component: OporTimelineChart,
  decorators: [moduleMetadata({ imports: [OporTimelineChart] })],
  parameters: {
    docs: {
      description: {
        component:
          'A series over time with the moments that explain it. The chart is an image named by `label` and a summary; every point and its events are in a hidden table; Tab reaches the plot once and ← → Home End read each point with what happened that day. A flag with `isAction` is a button (`eventClick`); a flag cut by its width shows its whole text in a tooltip only while cut. Tones: green, red, violet (the agent, the default), always with their label. `benchmark` draws the peers\' dashed line.',
      },
    },
  },
  args: { label: 'Response time, last 14 days', height: 180, hasArea: true, isSmooth: true, hasBenchmark: true },
  render: (args) => ({
    props: { ...args, points, events, ms: (v: number) => `${v} ms` },
    template: `
      <div style="max-width: 640px">
        <opor-timeline-chart [label]="label" [points]="points" [events]="events" [format]="ms" [height]="height" [hasArea]="hasArea" [isSmooth]="isSmooth" [benchmark]="hasBenchmark ? { value: 42, group: '312 Acme databases' } : null" />
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const TimelineChart: Story = {};
export const Narrow: Story = {
  name: 'Narrow (cut flags)',
  render: () => ({
    props: { points, events, ms: (v: number) => `${v} ms` },
    template: `<div style="max-width: 320px"><opor-timeline-chart label="Response time" [points]="points" [events]="events" [format]="ms" [height]="160" /></div>`,
  }),
};
