import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideTriangleAlert } from '@lucide/angular';
import { OporBadge } from './badge';

type Args = OporBadge & { text: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Labels/Badge',
  component: OporBadge,
  decorators: [moduleMetadata({ imports: [OporBadge, LucideTriangleAlert] })],
  parameters: {
    docs: {
      description: {
        component:
          'A short label: a state, a type, a pack. The tone carries the meaning and the text says it: **neutral** (default), **green**, **amber**, **red**, **violet** (the agent), **blue**. `hasDot` adds a status dot in its tone, `[slot=icon-start]` a 12px icon (both decoration); `isMono` for identifiers. The wash is always opaque, so the text keeps 4.5:1 on any background; `isFloating` adds a ring in its tone, for a badge over an edge or the canvas (the page positions it).',
      },
    },
  },
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'green', 'amber', 'red', 'violet', 'blue'] },
    isMono: { control: 'boolean' },
    hasDot: { control: 'boolean' },
    isFloating: { control: 'boolean' },
  },
  args: { text: 'In use', tone: 'green', isMono: false, hasDot: false, isFloating: false },
  render: (args) => ({
    props: args,
    template: `<opor-badge [tone]="tone" [isMono]="isMono" [hasDot]="hasDot" [isFloating]="isFloating">{{ text }}</opor-badge>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => ({
    template: `<div class="sb-row">
      <opor-badge>Neutral</opor-badge><opor-badge tone="green">Saved</opor-badge><opor-badge tone="amber">Needs analysis</opor-badge>
      <opor-badge tone="red">At risk</opor-badge><opor-badge tone="violet">Simulation</opor-badge><opor-badge tone="blue">Preview</opor-badge>
    </div>`,
  }),
};

export const WithDot: Story = {
  name: 'With a dot',
  render: () => ({
    template: `<div class="sb-row">
      <opor-badge tone="green" hasDot>Running</opor-badge><opor-badge tone="amber" hasDot>Delayed</opor-badge>
      <opor-badge tone="red" hasDot>Failed</opor-badge><opor-badge hasDot>Paused</opor-badge>
    </div>`,
  }),
};

export const Mono: Story = { render: () => ({ template: `<opor-badge isMono>g0dq3zh1x8k2p</opor-badge>` }) };

export const Floating: Story = {
  name: 'isFloating (over the canvas)',
  render: () => ({
    template: `<div class="sb-row" style="padding: var(--opor-space-4); border-radius: var(--opor-radius-md); background: var(--opor-color-background-page)">
      <opor-badge isFloating tone="amber"><svg slot="icon-start" lucideTriangleAlert></svg>Needs a source</opor-badge>
      <opor-badge isFloating><svg slot="icon-start" lucideTriangleAlert></svg>Different granularity</opor-badge>
      <opor-badge isFloating tone="blue">Preview</opor-badge>
      <opor-badge isFloating tone="violet">Agent</opor-badge>
    </div>`,
  }),
};
