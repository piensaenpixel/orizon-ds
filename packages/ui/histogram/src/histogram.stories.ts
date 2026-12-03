import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import type { OporHistogramBucket, OporHistogramTone } from '@opor/primitives/histogram';
import { OporHistogram } from './histogram';

const hours: OporHistogramBucket[] = Array.from({ length: 24 }, (_, h) => ({
  label: `${String(h).padStart(2, '0')}:00`,
  value: [2, 1, 9, 14, 6, 3][h % 6] * (h > 18 ? 0.5 : 1),
}));

type Args = { label: string; summary: string; tone: OporHistogramTone; axisEvery: number; hasThreshold: boolean; hasHighlight: boolean; hasBenchmark: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Charts/Histogram',
  component: OporHistogram,
  decorators: [moduleMetadata({ imports: [OporHistogram] })],
  parameters: {
    docs: {
      description: {
        component:
          'A count per bucket. `label` says what it counts and `summary` adds the reading. Bars are for the eye: a hidden table lists every bucket and what its colour means ("now", "over 12 rows", a note). `tone` colours every bar (blue data, violet the agent); `threshold` colours the bars over it; `highlight` with `highlightLabel` marks one bar and steps the others back. Tab reaches the plot once (← → Home End). `size="sm"` is a sparkline: an image named by label and summary.',
      },
    },
  },
  argTypes: { tone: { control: 'inline-radio', options: ['neutral', 'blue', 'violet', 'green', 'amber', 'red'] } },
  args: { label: 'Rows per hour, last 24 hours', summary: 'Busiest hour 03:00', tone: 'neutral', axisEvery: 6, hasThreshold: true, hasHighlight: true, hasBenchmark: false },
  render: (args) => ({
    props: { ...args, hours },
    template: `
      <div style="max-width: 640px">
        <opor-histogram [label]="label" [summary]="summary" [data]="hours" [tone]="tone" [axisEvery]="axisEvery" [threshold]="hasThreshold ? { value: 12, tone: 'amber', label: '12 rows' } : null" [highlight]="hasHighlight ? 21 : undefined" highlightLabel="Now" [benchmark]="hasBenchmark ? { value: 6, group: '312 Acme databases' } : null" />
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Histogram: Story = {};
export const Sparkline: Story = {
  render: () => ({
    template: `
      <p style="margin: 0">
        <span style="color: var(--opor-color-text-muted)">Rows per day </span>
        <opor-histogram size="sm" label="Rows per day" summary="0 rows on Nov 3 and 4" [data]="[5, 6, 0, 0, 7, 6, 5]" tone="blue" />
      </p>`,
  }),
};
export const Tones: Story = {
  render: () => ({
    props: { data: [3, 5, 4, { label: '4', value: 0, tone: 'red', note: 'no data' }, 6, 7, 5] },
    template: `
      <div style="display: grid; gap: var(--opor-space-6); max-width: 480px">
        <opor-histogram label="Detections per day" tone="blue" [data]="[3, 5, 4, 6, 7, 5]" />
        <opor-histogram label="Agent actions per day" tone="violet" [data]="[1, 2, 2, 4, 3, 5]" />
        <opor-histogram label="Loads per day" summary="No load on day 4" [data]="data" />
      </div>`,
  }),
};
