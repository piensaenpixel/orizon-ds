import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporTooltip } from '@opor/ui/tooltip';
import { OporCheckbox } from './checkbox';

type Args = { text: string; isChecked: boolean; disabled: boolean; isDisabledInteractive: boolean; isInvalid: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Checkbox',
  component: OporCheckbox,
  decorators: [moduleMetadata({ imports: [OporCheckbox, OporField, OporTooltip] })],
  parameters: {
    docs: {
      description: {
        component:
          'Ticks an item in a list, or a condition confirmed later with Save, on a native `button[opor-checkbox]` (`role="checkbox"`). For a setting that takes effect at once, use a Toggle. Its text (the default slot) names it and is part of the target; inside a Field the Field becomes a group. Without text, name it with `label`, `labelledBy` or a Field label. `[(isChecked)]`, `formControlName` or `ngModel`. "Coming soon": `disabled isDisabledInteractive` keeps it focusable, so a tooltip on the checkbox itself says why.',
      },
    },
  },
  argTypes: {
    text: { control: 'text' },
    isChecked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    isDisabledInteractive: { control: 'boolean' },
    isInvalid: { control: 'boolean' },
  },
  args: { text: 'Include DWH', isChecked: true, disabled: false, isDisabledInteractive: false, isInvalid: false },
  render: (args) => ({
    props: args,
    template: `<button opor-checkbox [disabled]="disabled" [isDisabledInteractive]="isDisabledInteractive" [isInvalid]="isInvalid" [(isChecked)]="isChecked">{{ text }}</button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const States: Story = {
  render: () => ({
    template: `<div style="display: flex; flex-direction: column; gap: var(--opor-space-1); align-items: flex-start">
      <button opor-checkbox>Unticked</button>
      <button opor-checkbox [isChecked]="true">Ticked</button>
      <button opor-checkbox isIndeterminate>Some ticked (indeterminate)</button>
      <button opor-checkbox isInvalid>Invalid</button>
      <button opor-checkbox disabled>Disabled</button>
      <button opor-checkbox disabled [isChecked]="true">Disabled and ticked</button>
    </div>`,
  }),
};

export const WithoutText: Story = {
  name: 'Without text (a table row)',
  parameters: { docs: { description: { story: 'The box alone, named by `label`; its target still reaches 24px.' } } },
  render: () => ({
    props: { selected: false },
    template: `<button opor-checkbox label="Select PROD_ACME_01" [(isChecked)]="selected"></button>`,
  }),
};

export const Group: Story = {
  name: 'A list in a Field',
  render: () => ({
    props: { awr: true, ash: true, dwh: false },
    template: `<opor-field label="Sources to load" hint="AWR and ASH are on by default">
      <div style="display: flex; flex-direction: column; align-items: flex-start">
        <button opor-checkbox [(isChecked)]="awr">AWR snapshots</button>
        <button opor-checkbox [(isChecked)]="ash">ASH samples</button>
        <button opor-checkbox [(isChecked)]="dwh">Include DWH</button>
      </div>
    </opor-field>`,
  }),
};

export const ComingSoon: Story = {
  name: 'Disabled, Coming soon',
  parameters: { docs: { description: { story: '`disabled isDisabledInteractive` keeps it in the tab order; the tooltip on the checkbox says why.' } } },
  render: () => ({
    template: `<button opor-checkbox disabled isDisabledInteractive oporTooltip="Coming soon">Include Exadata metrics</button>`,
  }),
};
