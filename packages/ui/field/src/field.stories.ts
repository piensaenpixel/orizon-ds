import { JsonPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporInput } from '@opor/ui/input';
import { OporRadioGroup } from '@opor/ui/radio-group';
import { OporField } from './field';

type Args = { label: string; hint: string; error: string; isRequired: boolean; value: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Field',
  component: OporField,
  decorators: [
    moduleMetadata({ imports: [OporField, OporInput, OporRadioGroup, ReactiveFormsModule, JsonPipe] }),
    componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A label, a control, a hint and an error. Input and Select are named by the label (`<label for>` on a native control, aria-labelledby on a Select); a RadioGroup is pointed at it with aria-labelledby. The hint and the error describe the control, the error sets aria-invalid, `isRequired` sets aria-required and shows an asterisk. With anything else inside (a group of checkboxes) the Field becomes a group named by its label. An error that appears or changes after the first render is announced by a hidden live region. Slot: `[slot=label-end]` goes at the end of the label row.',
      },
    },
  },
  argTypes: { error: { control: 'text' }, hint: { control: 'text' } },
  args: { label: 'Name', hint: 'Visible to everyone in the workspace', error: '', isRequired: false, value: 'Nightly index review' },
  render: (args) => ({
    props: args,
    template: `<opor-field [label]="label" [hint]="hint" [error]="error" [isRequired]="isRequired"><input opor-input [value]="value" /></opor-field>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Required: Story = {
  render: () => ({ template: `<opor-field label="Workflow name" isRequired><input opor-input placeholder="Nightly index review" /></opor-field>` }),
};
export const LabelEnd: Story = {
  name: 'With something at the end of the label row',
  render: () => ({
    template: `<opor-field label="Description" hint="What the workflow is for"><span slot="label-end">0 / 280</span><textarea opor-input rows="3"></textarea></opor-field>`,
  }),
};
export const WithError: Story = {
  name: 'With an error',
  parameters: { docs: { description: { story: 'Type something that is not a port. The message says what is wrong and how to fix it; it goes as soon as the value is valid.' } } },
  render: () => ({
    props: {
      v: '1521x',
      err(v: string) {
        return /^\d+$/.test(v) && +v >= 1 && +v <= 65535 ? null : 'Enter a port between 1 and 65535.';
      },
    },
    template: `<opor-field label="Port" hint="The listener port of the database." [error]="err(v)"><input opor-input isMono [value]="v" (input)="v = $any($event.target).value" /></opor-field>`,
  }),
};
export const AroundRadios: Story = {
  name: 'Around a RadioGroup',
  render: () => ({
    props: { v: 'table' },
    template: `<opor-field label="What it reads" hint="Pick one"><opor-radio-group [options]="[{ value: 'table', label: 'Table' }, { value: 'column', label: 'Column' }]" [(value)]="v" /></opor-field>`,
  }),
};
export const Group: Story = {
  name: 'Around a group',
  parameters: { docs: { description: { story: 'Checkboxes with their own text name themselves: the Field becomes role="group" named by its label.' } } },
  render: () => ({
    template: `<opor-field label="Databases" hint="Pick the ones to analyze"><div class="sb-stack"><label><input type="checkbox" checked /> PROD_ACME_01</label><label><input type="checkbox" /> DWH_ACME</label></div></opor-field>`,
  }),
};
export const ReactiveForm: Story = {
  name: 'In a reactive form',
  render: () => {
    const form = new FormGroup({
      name: new FormControl('Nightly index review', { nonNullable: true, validators: Validators.required }),
      notes: new FormControl('', { nonNullable: true }),
    });
    return {
      props: { form },
      template: `<form [formGroup]="form" class="sb-stack">
        <opor-field label="Name" isRequired [error]="form.controls.name.invalid ? 'Give the workflow a name.' : null"><input opor-input formControlName="name" /></opor-field>
        <opor-field label="Notes" hint="Optional"><textarea opor-input rows="3" formControlName="notes"></textarea></opor-field>
        <pre>{{ form.value | json }}</pre>
      </form>`,
    };
  },
};
