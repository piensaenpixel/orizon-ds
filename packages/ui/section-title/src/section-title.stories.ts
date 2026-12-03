import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporButton } from '@opor/ui/button';
import { OporCard } from '@opor/ui/card';
import { OporSectionLevelPrimitive } from '@opor/primitives/core';
import { OporSectionTitle } from './section-title';

type Args = OporSectionTitle & { text: string; level: number | undefined };

const meta: Meta<Args> = {
  title: 'Opor UI/Containers/SectionTitle',
  component: OporSectionTitle,
  decorators: [moduleMetadata({ imports: [OporSectionTitle, OporSectionLevelPrimitive, OporButton, OporCard] })],
  parameters: {
    docs: {
      description: {
        component:
          'The small uppercase heading of a section inside a panel or a card, with an optional action in `[slot=actions]`. The heading level fits the page outline and never changes the look: `level` (2 to 6), else the level of the surface around it (h3 in a Modal or SidePanel, one below the title of a Card), else h2. `[oporSectionLevel]` sets it for a block of your own.',
      },
    },
  },
  argTypes: { level: { control: 'inline-radio', options: [undefined, 2, 3, 4, 5, 6] } },
  args: { text: 'Sources', level: undefined },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 360px"><opor-section-title [level]="level">{{ text }}</opor-section-title></div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithAction: Story = {
  name: 'With an action',
  render: () => ({
    template: `<div style="max-width: 360px"><opor-section-title>Sources <button opor-button size="xs" slot="actions">Add</button></opor-section-title></div>`,
  }),
};

export const InACard: Story = {
  name: 'Sections in a card',
  parameters: {
    docs: { description: { story: 'The card title is an h2 here, so `[oporSectionLevel]="3"` makes every section title inside an h3.' } },
  },
  render: () => ({
    template: `<opor-card style="max-width: 420px" title="PROD_ACME_01" [level]="2" isPadded>
      <div [oporSectionLevel]="3">
        <opor-section-title>Sources</opor-section-title>
        <p style="margin: 0 0 var(--opor-space-4)">20 of 30 loaded.</p>
        <opor-section-title>Workflows <button opor-button size="xs" slot="actions">New</button></opor-section-title>
        <p style="margin: 0">2 running.</p>
      </div>
    </opor-card>`,
  }),
};
