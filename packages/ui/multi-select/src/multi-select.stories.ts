import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporMultiSelect, type OporMultiSelectSize } from './multi-select';

type Args = { size: OporMultiSelectSize; isMono: boolean; disabled: boolean };

const SCHEMAS = ['CORE', 'BATCH', 'HR', 'FINANCE', 'DWH', 'STAGING', 'AUDIT', 'REPORTING', 'SALES', 'LOGISTICS', 'ARCHIVE', 'TEMP'];

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/MultiSelect',
  component: OporMultiSelect,
  decorators: [moduleMetadata({ imports: [OporMultiSelect, OporField] })],
  parameters: {
    docs: {
      description: {
        component:
          'Pick any number of values from a list, or All. A button that opens a small dialog with a search field and a checkbox per option, plus "All". The value is the list of ticked values; an empty list means All (no filter). A form control (`[(value)]`, `formControlName`, `ngModel`); `[(isOpen)]` is the state of the panel. Named by a Field label or `label`, plus what is ticked; `unit` names the options in the search field and the count beside All. Keyboard: ArrowDown opens it, the arrows move between the search and the options, letters jump between options, Space ticks, Escape clears the search and then closes. A ticked row shows the box with a check, never a bar on its side.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    isMono: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { size: 'md', isMono: true, disabled: false },
  render: (args) => ({
    props: { ...args, schemas: SCHEMAS, v: ['CORE', 'BATCH'] },
    template: `<div style="max-width: var(--opor-size-popover-toggletip)"><opor-field label="Schemas"><opor-multi-select unit="schemas" [options]="schemas" [size]="size" [isMono]="isMono" [disabled]="disabled" [(value)]="v" /></opor-field></div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const All: Story = {
  name: 'Nothing ticked (All)',
  render: () => ({
    props: { schemas: SCHEMAS, v: [] },
    template: `<div style="max-width: var(--opor-size-popover-toggletip)"><opor-field label="Schemas" hint="All schemas are watched unless you pick some"><opor-multi-select unit="schemas" isMono [options]="schemas" [(value)]="v" /></opor-field></div>`,
  }),
};

export const Many: Story = {
  name: 'Many ticked (two labels and how many more)',
  render: () => ({
    props: { schemas: SCHEMAS, v: ['CORE', 'BATCH', 'HR', 'DWH', 'SALES'] },
    template: `<div style="max-width: var(--opor-size-popover-toggletip)"><opor-field label="Schemas"><opor-multi-select unit="schemas" isMono [options]="schemas" [(value)]="v" /></opor-field></div>`,
  }),
};

export const Toolbar: Story = {
  name: 'In a toolbar (size sm, label)',
  render: () => ({
    props: {
      states: [
        { value: 'ok', label: 'Healthy', hint: '18' },
        { value: 'warn', label: 'Needs attention', hint: '4' },
        { value: 'down', label: 'Broken', hint: '1' },
        { value: 'off', label: 'Paused', hint: '2', disabled: true },
      ],
      v: ['warn', 'down'],
    },
    template: `<div style="display: flex; gap: var(--opor-space-2); max-width: var(--opor-size-popover-md)"><opor-multi-select size="sm" label="Status" unit="statuses" allLabel="Any status" [options]="states" [(value)]="v" /></div>`,
  }),
};

export const Open: Story = {
  name: 'Open',
  render: () => ({
    props: { schemas: SCHEMAS, v: ['CORE'], open: true },
    template: `<div style="max-width: var(--opor-size-popover-toggletip); min-height: var(--opor-size-command-palette-list)"><opor-field label="Schemas"><opor-multi-select unit="schemas" isMono [options]="schemas" [(value)]="v" [(isOpen)]="open" /></opor-field></div>`,
  }),
};

export const Disabled: Story = {
  render: () => ({
    props: { schemas: SCHEMAS },
    template: `<div style="max-width: var(--opor-size-popover-toggletip)"><opor-field label="Schemas"><opor-multi-select unit="schemas" isMono disabled [options]="schemas" [value]="['CORE']" /></opor-field></div>`,
  }),
};
