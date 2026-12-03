import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporTooltip } from '@opor/ui/tooltip';
import { OporToggle } from './toggle';

type Args = { label: string; isChecked: boolean; disabled: boolean; isDisabledInteractive: boolean; isInvalid: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Toggle',
  component: OporToggle,
  decorators: [moduleMetadata({ imports: [OporToggle, OporField, OporTooltip] })],
  parameters: {
    docs: {
      description: {
        component:
          'A switch that takes effect at once, on a native `button[opor-toggle]` (`role="switch"`). For a choice confirmed later with Save, or an item of a list, use a Checkbox. `[(isChecked)]`, `formControlName` or `ngModel`. Named by the label of the Field around it, else `label` or `labelledBy` (the text of a settings row). The track is 20px and its target 24px; on is the ink track with the knob at the end. "Coming soon": `disabled isDisabledInteractive` keeps it focusable, so a tooltip on the switch itself (`oporTooltip`) says why.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    isChecked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    isDisabledInteractive: { control: 'boolean' },
    isInvalid: { control: 'boolean' },
  },
  args: { label: 'Active', isChecked: true, disabled: false, isDisabledInteractive: false, isInvalid: false },
  render: (args) => ({
    props: args,
    template: `<button opor-toggle [label]="label" [disabled]="disabled" [isDisabledInteractive]="isDisabledInteractive" [isInvalid]="isInvalid" [(isChecked)]="isChecked"></button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const States: Story = {
  render: () => ({
    template: `<div style="display: flex; gap: var(--opor-space-4); align-items: center">
      <button opor-toggle label="Off"></button>
      <button opor-toggle label="On" [isChecked]="true"></button>
      <button opor-toggle label="Disabled off" disabled></button>
      <button opor-toggle label="Disabled on" disabled [isChecked]="true"></button>
    </div>`,
  }),
};

export const SettingsRow: Story = {
  name: 'In a settings row',
  parameters: { docs: { description: { story: 'The text of the row names the switch with `labelledBy`.' } } },
  render: () => ({
    props: { on: true },
    template: `<div style="display: flex; align-items: center; justify-content: space-between; max-width: 384px; gap: var(--opor-space-4)">
      <span id="story-autoscale" style="font-size: var(--opor-font-size-md)">Pause loads during business hours</span>
      <button opor-toggle labelledBy="story-autoscale" [(isChecked)]="on"></button>
    </div>`,
  }),
};

export const InField: Story = {
  name: 'In a Field',
  render: () => ({
    props: { on: false },
    template: `<opor-field style="max-width: 320px" label="Email me when it fails" hint="To the workspace owners">
      <button opor-toggle [(isChecked)]="on"></button>
    </opor-field>`,
  }),
};

export const ComingSoon: Story = {
  name: 'Disabled, Coming soon',
  parameters: { docs: { description: { story: '`disabled isDisabledInteractive` keeps it in the tab order; the tooltip on the switch says why.' } } },
  render: () => ({
    template: `<button opor-toggle label="Auto-scale" disabled isDisabledInteractive oporTooltip="Coming soon"></button>`,
  }),
};
