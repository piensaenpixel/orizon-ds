import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideEyeOff } from '@lucide/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import { OporCard } from './card';

type Args = OporCard & { body: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Containers/Card',
  component: OporCard,
  decorators: [moduleMetadata({ imports: [OporCard, OporButton, OporBadge, LucideEyeOff] })],
  parameters: {
    docs: {
      description: {
        component:
          'The base surface. `title` gives it a header: a heading (h3 by default, `level` 2 to 6 fits it to the page outline), an icon in `[slot=icon-start]` and `meta` (grey text on the end side). `[slot=actions]` goes on the end side of the header; `[slot=footer]` under a line, full width. `isPadded` pads only the body. Empty slots draw nothing.',
      },
    },
  },
  argTypes: {
    level: { control: 'inline-radio', options: [2, 3, 4, 5, 6] },
    isPadded: { control: 'boolean' },
  },
  args: { title: 'Installation health', meta: '2 to review', level: 3, isPadded: true, body: 'The base surface: the card colour, a 1px ring, radius 12.' },
  render: (args) => ({
    props: args,
    template: `<opor-card style="max-width: 640px" [title]="title" [meta]="meta" [level]="level" [isPadded]="isPadded"><p style="margin: 0">{{ body }}</p></opor-card>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Plain: Story = {
  name: 'No header',
  render: () => ({ template: `<opor-card style="max-width: 640px" isPadded><p style="margin: 0">A plain surface with padding.</p></opor-card>` }),
};

export const WithActions: Story = {
  name: 'With an icon and an action',
  render: () => ({
    template: `<opor-card style="max-width: 640px" title="What I couldn't analyze" isPadded>
      <svg slot="icon-start" lucideEyeOff></svg>
      <button opor-button size="sm" slot="actions">Test connection</button>
      <p style="margin: 0">Three views need SELECT before Orizon can read them.</p>
    </opor-card>`,
  }),
};

export const WithFooter: Story = {
  name: 'With a footer',
  render: () => ({
    template: `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--opor-space-3); max-width: 640px">
      <opor-card title="Jira" isPadded>
        <p style="margin: 0">Tickets with the finding and its fix.</p>
        <div slot="footer" class="sb-row" style="justify-content: space-between"><opor-badge tone="green" hasDot>Connected</opor-badge><span>2 workflows</span></div>
      </opor-card>
      <opor-card title="Pick detections" isPadded>
        <p style="margin: 0">The list to pick from.</p>
        <div slot="footer" class="sb-row" style="justify-content: space-between"><span>2 detections · 5 sources</span><button opor-button variant="primary" size="sm">Build</button></div>
      </opor-card>
    </div>`,
  }),
};

export const Unpadded: Story = {
  name: 'Without padding (a list fills it)',
  render: () => ({
    template: `<opor-card style="max-width: 640px" title="Sources" meta="20 of 30" [level]="2" titleId="sources-title">
      <button opor-button size="sm" slot="actions">Load</button>
      <ul aria-labelledby="sources-title" style="margin: 0; padding: var(--opor-space-3) var(--opor-space-5); list-style: none">
        <li>ora_sqlstats</li><li>ora_segments</li><li>ora_sessions</li>
      </ul>
    </opor-card>`,
  }),
};
