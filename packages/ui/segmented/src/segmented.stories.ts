import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideLayoutGrid, LucideList } from '@lucide/angular';
import { OporField } from '@opor/ui/field';
import { OporSegment, OporSegmented, type OporSegmentedSize } from './segmented';

type Args = { label: string; size: OporSegmentedSize; disabled: boolean; value: string | null };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Segmented',
  component: OporSegmented,
  subcomponents: { OporSegment },
  decorators: [moduleMetadata({ imports: [OporSegment, OporSegmented, OporField, LucideLayoutGrid, LucideList] })],
  parameters: {
    docs: {
      description: {
        component:
          'Picks one of a few options in place: Oracle version, PRO / PRE / DEV, the variant of a view. A radio group of `button[opor-segment]`: one Tab stop on the selected option, the left and right arrows (and Home and End) move and select, following the reading direction; a pill slides under the selected option. Named by a Field label, `label` or `labelledBy`. A form control (`[(value)]`, `formControlName`, `ngModel`). `size`: xs 20, sm 24, md 28 (default), lg 32px. An icon-only segment takes `label`. Wider than its container it scrolls sideways inside its track, never the page. For questions with longer answers use RadioGroup; for options that need a line of explanation, Option.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    disabled: { control: 'boolean' },
  },
  args: { label: 'Environment', size: 'md', disabled: false, value: 'PRO' },
  render: (args) => ({
    props: args,
    template: `<opor-segmented [label]="label" [size]="size" [disabled]="disabled" [(value)]="value">
      <button opor-segment value="PRO">PRO</button>
      <button opor-segment value="PRE">PRE</button>
      <button opor-segment value="DEV">DEV</button>
    </opor-segmented>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => ({
    props: { value: '7d', sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div style="display: flex; flex-direction: column; gap: var(--opor-space-3); align-items: flex-start">
      @for (s of sizes; track s) {
        <opor-segmented [label]="'Period, ' + s" [size]="s" [(value)]="value">
          <button opor-segment value="24h">24h</button>
          <button opor-segment value="7d">7d</button>
          <button opor-segment value="30d">30d</button>
          <button opor-segment value="90d">90d</button>
        </opor-segmented>
      }
    </div>`,
  }),
};

export const InField: Story = {
  name: 'In a Field (Oracle version)',
  render: () => ({
    props: { value: '19c' },
    template: `<opor-field label="Oracle version" hint="The version of the database you connect">
      <opor-segmented [(value)]="value">
        <button opor-segment value="12c">12c</button>
        <button opor-segment value="19c">19c</button>
        <button opor-segment value="21c">21c</button>
        <button opor-segment value="23ai">23ai</button>
      </opor-segmented>
    </opor-field>`,
  }),
};

export const WithIcons: Story = {
  name: 'With icons',
  render: () => ({
    props: { value: 'list' },
    template: `<div style="display: flex; gap: var(--opor-space-3); align-items: center">
      <opor-segmented label="View" [(value)]="value">
        <button opor-segment value="list"><svg slot="icon-start" lucideList></svg>List</button>
        <button opor-segment value="grid"><svg slot="icon-start" lucideLayoutGrid></svg>Grid</button>
      </opor-segmented>
      <opor-segmented label="View, icons only" size="sm" [(value)]="value">
        <button opor-segment value="list" label="List"><svg slot="icon-start" lucideList></svg></button>
        <button opor-segment value="grid" label="Grid"><svg slot="icon-start" lucideLayoutGrid></svg></button>
      </opor-segmented>
    </div>`,
  }),
};

export const DisabledOption: Story = {
  name: 'A disabled option',
  render: () => ({
    props: { value: 'PRO' },
    template: `<opor-segmented label="Environment" [(value)]="value">
      <button opor-segment value="PRO">PRO</button>
      <button opor-segment value="PRE" disabled>PRE</button>
      <button opor-segment value="DEV">DEV</button>
    </opor-segmented>`,
  }),
};

export const Disabled: Story = { args: { disabled: true } };

export const Overflow: Story = {
  name: 'Wider than its container',
  render: () => ({
    props: { value: 'All' },
    template: `<div style="max-width: 260px; padding: var(--opor-space-2); outline: var(--opor-border-width) dashed var(--opor-color-border)">
      <opor-segmented label="Reason" [(value)]="value">
        <button opor-segment value="All">All</button>
        <button opor-segment value="Top consumer">Top consumer</button>
        <button opor-segment value="Behavior change">Behavior change</button>
        <button opor-segment value="No clear cause">No clear cause</button>
      </opor-segmented>
    </div>`,
  }),
};
