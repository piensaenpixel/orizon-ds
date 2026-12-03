import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporRadioGroup } from './radio-group';

type Args = OporRadioGroup & { disabled: boolean };

const frequencies = [
  { value: 'hourly', label: 'Hourly', hint: 'Every hour, on the hour' },
  { value: 'daily', label: 'Daily', hint: 'At 06:00, before the working day' },
  { value: 'weekly', label: 'Weekly', hint: 'On Mondays at 06:00' },
];

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/RadioGroup',
  component: OporRadioGroup,
  decorators: [moduleMetadata({ imports: [OporRadioGroup, OporField, ReactiveFormsModule] }), componentWrapperDecorator((story) => `<div style="max-width: 420px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'One answer out of a few, as a list of native radios with a label (and an optional hint) each. Use it for questions (Yes / No / I don’t know) and settings; to switch a view, use a segmented control. It grows to any number of options and any label length, and reads the same on a phone. The arrow keys move between the options (native). `label` is the question: it names the group, and `hasVisibleLabel` also shows it. Inside a Field, leave `label` out: the Field names it. `disabled` turns off every option; `disabled` on an option, only that one.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    hasVisibleLabel: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { label: 'How often should it run?', hasVisibleLabel: true, disabled: false },
  render: (args) => ({
    props: { ...args, v: 'daily', frequencies },
    template: `<opor-radio-group [label]="label" [hasVisibleLabel]="hasVisibleLabel" [disabled]="disabled" [options]="frequencies" [(value)]="v" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Question: Story = {
  name: 'A question (label for screen readers only)',
  render: () => ({
    props: { v: null },
    template: `<p>Is this plan change expected?</p><opor-radio-group label="Is this plan change expected?" [options]="['Yes', 'No', 'I don’t know']" [(value)]="v" />`,
  }),
};
export const WithHints: Story = {
  name: 'With hints',
  render: () => ({ props: { v: 'daily', frequencies }, template: `<opor-radio-group label="Frequency" hasVisibleLabel [options]="frequencies" [(value)]="v" />` }),
};
export const DisabledOption: Story = {
  name: 'A disabled option',
  render: () => ({
    props: {
      v: 'table',
      options: [
        { value: 'table', label: 'Table' },
        { value: 'column', label: 'Column' },
        { value: 'tablespace', label: 'Tablespace', hint: 'Needs the DBA role', disabled: true },
      ],
    },
    template: `<opor-radio-group label="What it reads" hasVisibleLabel [options]="options" [(value)]="v" />`,
  }),
};
export const Disabled: Story = {
  render: () => ({ props: { frequencies }, template: `<opor-radio-group label="Frequency" hasVisibleLabel disabled value="daily" [options]="frequencies" />` }),
};
export const InAField: Story = {
  name: 'In a Field (hint and error)',
  render: () => ({
    props: { frequencies },
    template: `<opor-field label="Frequency" hint="You can change it later" error="Choose how often it runs." isRequired><opor-radio-group [options]="frequencies" /></opor-field>`,
  }),
};
export const ReactiveForm: Story = {
  name: 'In a reactive form',
  render: () => {
    const frequency = new FormControl('weekly', { nonNullable: true });
    return {
      props: { frequency, frequencies },
      template: `<opor-field label="Frequency"><opor-radio-group [options]="frequencies" [formControl]="frequency" /></opor-field><p>Value: {{ frequency.value }}</p>`,
    };
  },
};
