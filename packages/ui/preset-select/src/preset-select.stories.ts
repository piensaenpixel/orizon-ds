import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporPresetSelect, type OporPresetSelectSize, type OporPresetSelectVariant } from './preset-select';

type Args = { size: OporPresetSelectSize; variant: OporPresetSelectVariant; disabled: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/PresetSelect',
  component: OporPresetSelect,
  decorators: [moduleMetadata({ imports: [OporPresetSelect, OporField] })],
  parameters: {
    docs: {
      description: {
        component:
          'The usual values of a setting plus "Custom…", which opens a free field. It builds on Select: the list is an `opor-select` (same keyboard, type-ahead and layer). `presets` are numbers or strings (numbers formatted for the language); the value is a preset or what is typed in the free field (a number when the presets are numbers). Without `presets` it is only the free field. A form control (`[(value)]`, `formControlName`, `ngModel`); `[(isOpen)]` is the state of the list. Named by a Field label or `label`; the free field is named "Custom" plus that name. `variant="inline"` for a value inside a sentence; `size` as Select.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['default', 'inline'] },
    disabled: { control: 'boolean' },
  },
  args: { size: 'md', variant: 'default', disabled: false },
  render: (args) => ({
    props: { ...args, v: 30 },
    template: `<div style="max-width: 280px"><opor-field label="Retention (days)"><opor-preset-select [presets]="[7, 30, 90, 365]" [size]="size" [variant]="variant" [disabled]="disabled" [(value)]="v" /></opor-field></div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Inline: Story = {
  name: 'Inside a sentence (variant="inline")',
  render: () => ({
    props: { v: 30 },
    template: `<p>Indexes unused in the last <opor-preset-select variant="inline" label="Days" [presets]="[7, 30, 90]" [(value)]="v" /> days</p>`,
  }),
};

export const Custom: Story = {
  name: 'A custom value',
  render: () => ({
    props: { v: 45, inline: 14 },
    template: `
      <div class="sb-stack" style="max-width: 280px">
        <opor-field label="Retention (days)" hint="Pick a usual value or type your own"><opor-preset-select [presets]="[7, 30, 90]" [(value)]="v" /></opor-field>
        <p>Alert after <opor-preset-select variant="inline" label="Minutes" [presets]="[5, 15, 60]" [(value)]="inline" /> minutes of lock wait</p>
      </div>`,
  }),
};

export const Strings: Story = {
  name: 'String presets',
  render: () => ({
    props: { v: 'Daily' },
    template: `<div style="max-width: 280px"><opor-field label="Frequency"><opor-preset-select [presets]="['Hourly', 'Daily', 'Weekly']" [(value)]="v" /></opor-field></div>`,
  }),
};

export const FreeOnly: Story = {
  name: 'Without presets (only the free field)',
  render: () => ({
    props: { v: '80%' },
    template: `<div style="max-width: 280px"><opor-field label="Threshold"><opor-preset-select [(value)]="v" /></opor-field></div>`,
  }),
};
