import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporStat, OporStatGroup } from './stat';

const meta: Meta<OporStat> = {
  title: 'Opor UI/Data/Stat',
  component: OporStat,
  subcomponents: { OporStatGroup },
  decorators: [moduleMetadata({ imports: [OporStat, OporStatGroup] })],
  parameters: {
    docs: {
      description: {
        component:
          'A number with what it counts: "12 open findings". `value` is a string (shown as it is) or a number (written with `format`, by default the locale\'s number format). `tone` colours the value only when it says something (amber needs attention, red is broken, green is fine) and `toneLabel` says it in words to screen readers ("needs attention") when the label does not. `total` adds " / 40", `sub` a line under it and `[slot=sub]` richer content there (a PeerCompare, a Status). `variant="card"` is a card of its own (a page\'s KPI row); the tile goes inside panels. `isText` is for a word instead of a number ("Healthy"). StatGroup lays several side by side, `cols` per row, two on a phone.',
      },
    },
  },
  args: { value: 12, label: 'Open findings', sub: '3 new today', variant: 'card', tone: 'neutral', toneLabel: '', isText: false },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'green', 'amber', 'red'] },
    variant: { control: 'inline-radio', options: ['tile', 'card'] },
    isText: { control: 'boolean' },
  },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 260px"><opor-stat [value]="value" [label]="label" [sub]="sub" [total]="total" [tone]="tone" [toneLabel]="toneLabel" [variant]="variant" [isText]="isText" /></div>`,
  }),
};
export default meta;
type Story = StoryObj<OporStat>;

export const Playground: Story = {};

export const Tiles: Story = {
  name: 'StatGroup of tiles',
  render: () => ({
    template: `
      <opor-stat-group [cols]="4" style="max-width: 640px">
        <opor-stat [value]="12" label="Open findings" sub="3 new today" tone="amber" toneLabel="needs attention" />
        <opor-stat [value]="2" label="Broken loads" tone="red" toneLabel="broken" />
        <opor-stat [value]="38" [total]="40" label="Tables loaded" />
        <opor-stat value="Healthy" isText label="Agent" tone="green" />
      </opor-stat-group>`,
  }),
};

export const Cards: Story = {
  name: 'StatGroup of cards (a KPI row)',
  render: () => ({
    template: `
      <opor-stat-group [cols]="3" style="max-width: 760px">
        <opor-stat variant="card" [value]="1234.5" label="Rows read per second" sub="Last 24 hours" />
        <opor-stat variant="card" [value]="7" label="Failed jobs" tone="red" toneLabel="broken" sub="2 since 06:00" />
        <opor-stat variant="card" value="No errors" isText label="Nightly batch" tone="green" />
      </opor-stat-group>`,
  }),
};

export const RichSub: Story = {
  name: 'With a rich sub line',
  parameters: {
    docs: { description: { story: '`[slot=sub]` takes richer content: a PeerCompare or a Status. Plain text here; the combined story comes after the merge.' } },
  },
  render: () => ({
    template: `<div style="max-width: 260px"><opor-stat variant="card" value="31 ms" label="Response time"><span slot="sub">26% better than peers</span></opor-stat></div>`,
  }),
};

export const Formatted: Story = {
  name: 'A number with its own format',
  render: () => ({
    props: { percent: (v: number) => `${Math.round(v * 100)}%` },
    template: `<div style="max-width: 260px"><opor-stat variant="card" [value]="0.934" [format]="percent" label="Cache hit ratio" tone="green" toneLabel="healthy" /></div>`,
  }),
};
