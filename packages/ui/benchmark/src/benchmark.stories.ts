import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporHistogram } from '@opor/ui/histogram';
import { OporStat } from '@opor/ui/stat';
import { OporBenchmarkKey } from './benchmark-key';
import { OporBenchmarkRule } from './benchmark-rule';
import { OporPeerCompare } from './peer-compare';
import { OporPeerNote } from './peer-note';

type Args = { value: number; peers: number; better: 'lower' | 'higher'; hasBar: boolean; isEmpty: boolean; group: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Charts/Benchmark',
  component: OporPeerCompare,
  subcomponents: { OporBenchmarkRule, OporBenchmarkKey, OporPeerNote },
  decorators: [moduleMetadata({ imports: [OporPeerCompare, OporPeerNote, OporBenchmarkKey, OporStat, OporHistogram] })],
  parameters: {
    docs: {
      description: {
        component:
          'How a database compares with its peers (similar databases). PeerCompare says it in words, green when better, amber when worse, neutral in line, with both numbers in a hidden sentence; `group` adds a tooltip on the line, `hasBar` a small track. BenchmarkRule is the dashed reference line over a plot, on a halo, with its label on an Info button in the gutter. BenchmarkKey is its key (decorative by default) and PeerNote says who the peers are. `oporPeerDelta` and `oporBenchLabel` are the same comparison for code.',
      },
    },
  },
  argTypes: { better: { control: 'inline-radio', options: ['lower', 'higher'] } },
  args: { value: 31, peers: 42, better: 'lower', hasBar: true, isEmpty: false, group: '312 Acme databases · 2–4 TB · OLTP' },
  render: (args) => ({
    props: { ...args, ms: (v: number) => `${v} ms` },
    template: `<div style="max-width: 360px"><opor-peer-compare [value]="value" [peers]="peers" [better]="better" [format]="ms" [group]="group" [hasBar]="hasBar" [isEmpty]="isEmpty" /></div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const PeerCompare: Story = {};
export const Verdicts: Story = {
  render: () => ({
    props: { ms: (v: number) => `${v} ms` },
    template: `
      <div style="display: grid; gap: var(--opor-space-4); max-width: 360px">
        <opor-peer-compare [value]="31" [peers]="42" [format]="ms" />
        <opor-peer-compare [value]="58" [peers]="42" [format]="ms" />
        <opor-peer-compare [value]="42.5" [peers]="42" [format]="ms" />
        <opor-peer-compare [value]="95" [peers]="74" better="higher" unit="pct" />
        <opor-peer-compare [value]="2" [peers]="4" />
        <opor-peer-compare [value]="0" [peers]="4" isEmpty />
        <opor-peer-compare [value]="31" [peers]="42" note="Measured before the upgrade" />
      </div>`,
  }),
};
export const InAStat: Story = {
  name: 'Under a KPI (in a Stat)',
  parameters: { docs: { description: { story: 'A Stat with the PeerCompare in its `[slot=sub]`.' } } },
  render: () => ({
    props: { ms: (v: number) => `${v} ms` },
    template: `
      <div style="max-width: 260px">
        <opor-stat [value]="31" [format]="ms" label="Response time">
          <opor-peer-compare slot="sub" [value]="31" [peers]="42" [format]="ms" group="312 Acme databases" />
        </opor-stat>
      </div>`,
  }),
};
export const RuleAndKey: Story = {
  name: 'BenchmarkRule, BenchmarkKey and PeerNote',
  parameters: {
    docs: {
      description: {
        story: 'A plot draws its own BenchmarkRule from `benchmark` (here a Histogram); BenchmarkKey is its key next to a legend and PeerNote says who the peers are.',
      },
    },
  },
  render: () => ({
    props: { ms: (v: number) => `${v} ms`, data: [38, 44, 41, 52, 47, 36, 33] },
    template: `
      <div style="max-width: 420px; display: grid; gap: var(--opor-space-3)">
        <opor-histogram label="Response time per day" summary="Highest on day 4, 52 ms" [data]="data" [format]="ms" [benchmark]="{ value: 42, group: '312 Acme databases' }" />
        <opor-benchmark-key label="Peers avg 42 ms" />
        <opor-peer-note group="312 Acme databases · 2–4 TB · OLTP" />
      </div>`,
  }),
};
