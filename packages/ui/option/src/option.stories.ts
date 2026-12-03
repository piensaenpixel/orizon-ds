import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideCloud, LucideServer, LucideSparkles, LucideWand, LucideZap } from '@lucide/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporOption, OporOptionGroup } from './option';

type Args = OporOptionGroup & { label: string; disabled: boolean; value: string | null };

const soon = `<opor-badge slot="corner">Soon</opor-badge>`;
const wide = 'style="max-width: 768px"';

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Option',
  component: OporOptionGroup,
  subcomponents: { OporOption },
  decorators: [moduleMetadata({ imports: [OporOption, OporOptionGroup, OporBadge, LucideCloud, LucideServer, LucideSparkles, LucideWand, LucideZap] })],
  parameters: {
    docs: {
      description: {
        component:
          'Cards to pick one of a few choices that need a line of explanation. Inside an `opor-option-group` (give it a `label`) each `button[opor-option]` is a radio with a `value`: one Tab stop on the selected option (or the first enabled one), the arrows move and select. The group is a form control (`[(value)]`, `formControlName`, `ngModel`); `columns` lays the cards out in 1 to 4 columns. The name is the default slot; `[slot=description]` is the line under it, `[slot=icon-start]` an icon and `[slot=corner]` a badge ("Soon"). `disabled` on an option takes it out of the tab order and the arrows skip it. On its own an option is a toggle button (`selected` sets `aria-pressed`). The selected card has a full ink ring, never a bar on its side.',
      },
    },
  },
  argTypes: {
    columns: { control: 'inline-radio', options: [1, 2, 3, 4] },
    disabled: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: { label: 'Where does it run?', columns: 3, disabled: false, value: 'cloud' },
  render: (args) => ({
    props: args,
    template: `<opor-option-group ${wide} [label]="label" [columns]="columns" [disabled]="disabled" [(value)]="value">
      <button opor-option value="cloud">Oracle Cloud<span slot="description">Autonomous Database or a VM in OCI</span></button>
      <button opor-option value="onprem">On-premises<span slot="description">Your own data center</span></button>
      <button opor-option value="other" disabled>Another cloud<span slot="description">AWS RDS, Azure</span>${soon}</button>
    </opor-option-group>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const NothingSelected: Story = {
  name: 'Nothing selected',
  parameters: { docs: { description: { story: 'With no value the first enabled option takes the Tab stop.' } } },
  render: () => ({
    props: { value: null, choices: ['Describe it', 'From a detection', 'From scratch'] },
    template: `<opor-option-group ${wide} label="How do you want to start?" columns="3" [(value)]="value">
      @for (choice of choices; track choice) {
        <button opor-option [value]="choice">{{ choice }}<span slot="description">A line that explains it.</span></button>
      }
    </opor-option-group>`,
  }),
};

export const WithIcons: Story = {
  name: 'With icons',
  render: () => ({
    props: { value: 'agent' },
    template: `<opor-option-group ${wide} label="How do you want to start?" columns="3" [(value)]="value">
      <button opor-option value="agent"><svg slot="icon-start" lucideSparkles></svg>Describe it<span slot="description">The agent drafts the workflow from a sentence.</span></button>
      <button opor-option value="detection"><svg slot="icon-start" lucideZap></svg>From a detection<span slot="description">Start from something Orizon already found.</span></button>
      <button opor-option value="scratch"><svg slot="icon-start" lucideWand></svg>From scratch<span slot="description">An empty canvas.</span></button>
    </opor-option-group>`,
  }),
};

export const OneColumn: Story = {
  name: 'One column',
  render: () => ({
    props: { value: 'cloud' },
    template: `<opor-option-group style="max-width: 384px" label="Where does it run?" [(value)]="value">
      <button opor-option value="cloud"><svg slot="icon-start" lucideCloud></svg>Oracle Cloud<span slot="description">Autonomous Database or a VM in OCI</span></button>
      <button opor-option value="onprem"><svg slot="icon-start" lucideServer></svg>On-premises<span slot="description">Your own data center</span></button>
    </opor-option-group>`,
  }),
};

export const DisabledOption: Story = {
  name: 'A disabled option with a corner badge',
  parameters: { docs: { description: { story: 'The badge describes the option ("Soon"); the arrows skip it.' } } },
  render: () => ({
    props: { value: 'cloud' },
    template: `<opor-option-group ${wide} label="Where does it run?" columns="3" [(value)]="value">
      <button opor-option value="cloud">Oracle Cloud<span slot="description">Autonomous Database or a VM in OCI</span></button>
      <button opor-option value="onprem">On-premises<span slot="description">Your own data center</span></button>
      <button opor-option value="other" disabled>Another cloud<span slot="description">AWS RDS, Azure</span>${soon}</button>
    </opor-option-group>`,
  }),
};

export const DisabledGroup: Story = {
  name: 'Disabled group',
  args: { disabled: true },
};

export const Single: Story = {
  name: 'On its own (toggle)',
  render: () => ({
    props: { on: false },
    template: `<div style="max-width: 384px">
      <button opor-option [selected]="on" (click)="on = !on">When a metric crosses a threshold<span slot="description">Runs as soon as a load arrives that meets it.</span></button>
    </div>`,
  }),
};
