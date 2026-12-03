import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporSelect } from './select';

const windows = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

type Args = OporSelect & { disabled: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Select',
  component: OporSelect,
  decorators: [moduleMetadata({ imports: [OporSelect, OporField] }), componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'Pick one value from a short list: a select-only combobox (W3C APG) that opens a listbox in a CDK overlay. Closed, Enter, Space, Alt+Down and the arrows open it without changing the value; Home / End open it on the first / last option; typing opens it on the first match. Open, the arrows, Home, End and Page Up / Down move, typing jumps (type-ahead), Enter or Space picks, Escape and Tab close without changing. Focus stays on the combobox. A form control (`[(value)]`, `formControlName`, `ngModel`), named by the Field around it or by `aria-label`. `size`: **md** (32px) by default, **sm** (28px) for toolbars. `variant="inline"` for a value inside a sentence, `isMono` for technical values.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['default', 'inline'] },
    isMono: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
  args: { size: 'md', variant: 'default', isMono: false, disabled: false, placeholder: 'Choose a window…' },
  render: (args) => ({
    props: { ...args, v: '', windows },
    template: `<opor-field label="Window"><opor-select [options]="windows" [(value)]="v" [size]="size" [variant]="variant" [isMono]="isMono" [disabled]="disabled" [placeholder]="placeholder" /></opor-field>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Default: Story = {
  render: () => ({ props: { v: '7d', windows }, template: `<opor-field label="Window"><opor-select [options]="windows" [(value)]="v" /></opor-field>` }),
};
export const HintsAndDisabled: Story = {
  name: 'Hints and a disabled option',
  render: () => ({
    props: {
      v: 'line',
      charts: [
        { value: 'line', label: 'Line', hint: 'Trends' },
        { value: 'bar', label: 'Bars', hint: 'Compare' },
        { value: 'table', label: 'Table' },
        { value: 'pie', label: 'Pie (not available)', disabled: true },
      ],
    },
    template: `<opor-field label="Chart"><opor-select [options]="charts" [(value)]="v" /></opor-field>`,
  }),
};
export const Placeholder: Story = {
  render: () => ({
    props: { v: '' },
    template: `<opor-field label="Owner"><opor-select placeholder="Choose someone…" [options]="['Ana García', 'Luis Pérez', 'Marta Ruiz', 'On-call DBA']" [(value)]="v" /></opor-field>`,
  }),
};
export const WithError: Story = {
  name: 'Error (Field error)',
  render: () => ({
    template: `<opor-field label="Database" error="Choose a database to continue."><opor-select placeholder="Choose a database…" value="" [options]="['PROD_ACME_01', 'PROD_ACME_02']" /></opor-field>`,
  }),
};
export const Disabled: Story = {
  render: () => ({ template: `<opor-field label="Frequency"><opor-select disabled value="Daily" [options]="['Hourly', 'Daily']" /></opor-field>` }),
};
export const LongList: Story = {
  name: 'Long list (scrolls, type-ahead)',
  render: () => ({
    props: {
      v: 'Madrid',
      cities: ['Amsterdam', 'Athens', 'Berlin', 'Brussels', 'Budapest', 'Copenhagen', 'Dublin', 'Helsinki', 'Lisbon', 'London', 'Madrid', 'Milan', 'Oslo', 'Paris', 'Prague', 'Rome', 'Stockholm', 'Vienna', 'Warsaw', 'Zurich'],
    },
    template: `<opor-field label="City"><opor-select [options]="cities" [(value)]="v" /></opor-field>`,
  }),
};
export const Sizes: Story = {
  render: () => ({
    props: { v: 'PROD_ACME_01', sizes: ['xs', 'sm', 'md', 'lg'], dbs: ['PROD_ACME_01', 'PROD_ACME_02', { value: 'All', label: 'All databases' }] },
    template: `<div class="sb-row">
      @for (size of sizes; track size) {
        <opor-select [size]="size" [label]="'Database, ' + size" [options]="dbs" [(value)]="v" />
      }
    </div>`,
  }),
};
export const Inline: Story = {
  name: 'Inside a sentence (variant="inline")',
  render: () => ({
    props: { v: 30 },
    template: `<p>Indexes unused in the last <opor-select variant="inline" aria-label="Days" [options]="[7, 30, 90]" [(value)]="v" /> days</p>`,
  }),
};
export const Mono: Story = {
  render: () => ({
    props: { v: 'g0dq3zh1x8k2p' },
    template: `<opor-field label="SQL_ID"><opor-select isMono [options]="['g0dq3zh1x8k2p', '7b2tdv1n4c9xz', 'a8f9x2l1p0q3r']" [(value)]="v" /></opor-field>`,
  }),
};
