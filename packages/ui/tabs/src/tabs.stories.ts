import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideBell, LucideDatabase, LucideSearch } from '@lucide/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import { OporTab, OporTabPanel, OporTabs } from './tabs';

type Args = OporTabs & { label: string; value: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/Tabs',
  component: OporTabs,
  subcomponents: { OporTab, OporTabPanel },
  decorators: [moduleMetadata({ imports: [OporTabs, OporTab, OporTabPanel, OporBadge, OporButton, LucideSearch, LucideBell, LucideDatabase] })],
  parameters: {
    docs: {
      description: {
        component:
          'Tabs switch between the views of a page (Segmented switches a setting in place). One Tab stop: the arrows and Home / End move and select, following the reading direction. The selected tab has the text colour and medium weight, and one line under the row slides to it; never a bar on its side. Name it with `label`. Put the content in `opor-tab-panel [tabs]="tabs"`: it is named by the selected tab, and is a Tab stop only while nothing inside it can take focus. With `value`, a panel belongs to one tab and is hidden while another is selected.',
      },
    },
  },
  argTypes: { label: { control: 'text' }, value: { control: 'inline-radio', options: ['findings', 'initiatives', 'alerts'] } },
  args: { label: 'Database views', value: 'findings' },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 640px">
      <opor-tabs #tabs [label]="label" [(value)]="value">
        <button opor-tab value="findings">Findings</button>
        <button opor-tab value="initiatives">Initiatives</button>
        <button opor-tab value="alerts">Alerts</button>
      </opor-tabs>
      <opor-tab-panel [tabs]="tabs">
        @switch (value) {
          @case ('findings') { <p style="margin: 0">3 findings to review on PROD_ACME_01.</p> }
          @case ('initiatives') { <p style="margin: 0">2 initiatives in progress.</p> }
          @default { <p style="margin: 0">No alerts in the last 24 hours.</p> }
        }
      </opor-tab-panel>
    </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithIcons: Story = {
  name: 'With icons and a count',
  render: () => ({
    props: { v: 'findings' },
    template: `<div style="max-width: 640px">
      <opor-tabs #tabs label="Database views" [(value)]="v">
        <button opor-tab value="findings"><svg slot="icon-start" lucideSearch></svg>Findings <opor-badge>3</opor-badge></button>
        <button opor-tab value="alerts"><svg slot="icon-start" lucideBell></svg>Alerts</button>
        <button opor-tab value="sources" disabled><svg slot="icon-start" lucideDatabase></svg>Sources</button>
      </opor-tabs>
      <opor-tab-panel [tabs]="tabs"><button opor-button size="sm">Open {{ v }}</button></opor-tab-panel>
    </div>`,
  }),
};

export const OnePanelPerTab: Story = {
  name: 'One panel per tab',
  parameters: {
    docs: { description: { story: 'Each panel takes the `value` of its tab and keeps its content while hidden (a form half filled in).' } },
  },
  render: () => ({
    props: { v: 'general' },
    template: `<div style="max-width: 640px">
      <opor-tabs #tabs label="Settings" [(value)]="v">
        <button opor-tab value="general">General</button>
        <button opor-tab value="team">Team</button>
      </opor-tabs>
      <opor-tab-panel [tabs]="tabs" value="general"><p style="margin: 0">Workspace name and region.</p></opor-tab-panel>
      <opor-tab-panel [tabs]="tabs" value="team"><p style="margin: 0">5 members.</p></opor-tab-panel>
    </div>`,
  }),
};

export const Overflow: Story = {
  name: 'More tabs than fit',
  render: () => ({
    props: { v: 'a', tabs: ['Findings', 'Initiatives', 'Alerts', 'Sources', 'Workflows', 'SQL plans', 'Wait events', 'Sessions'] },
    template: `<div style="max-width: 360px">
      <opor-tabs label="Database views" [(value)]="v">
        @for (t of tabs; track t; let i = $index) { <button opor-tab [value]="i === 0 ? 'a' : t">{{ t }}</button> }
      </opor-tabs>
    </div>`,
  }),
};
