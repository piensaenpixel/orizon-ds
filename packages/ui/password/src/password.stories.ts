import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporPassword, type OporPasswordSize } from './password';

type Args = { label: string; size: OporPasswordSize; disabled: boolean; isInvalid: boolean; value: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Password',
  component: OporPassword,
  decorators: [moduleMetadata({ imports: [OporPassword, OporField] })],
  parameters: {
    docs: {
      description: {
        component:
          'A field (mono) with a "Show password" toggle: `aria-pressed` says whether the text is shown, the name stays; the icon cross-fades from an eye to a crossed-out eye. Wrap it in a Field (the label points at the input), or give it a `label`. A form control: `[(value)]`, `formControlName` or `ngModel`; `[(isShown)]` shows the text. `autocomplete` is `current-password` by default, `new-password` when creating one. `size`: xs, sm, md (default, like an Input), lg.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    disabled: { control: 'boolean' },
    isInvalid: { control: 'boolean' },
  },
  args: { label: 'Password', size: 'md', disabled: false, isInvalid: false, value: 'tiger-scott-1521' },
  render: (args) => ({
    props: args,
    template: `<opor-password style="max-width: 320px" [label]="label" [size]="size" [disabled]="disabled" [isInvalid]="isInvalid" [(value)]="value" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const InField: Story = {
  name: 'In a Field',
  render: () => ({
    props: { value: '' },
    template: `<opor-field style="max-width: 320px" label="Database password" hint="The password of the ORIZON_RO user" isRequired>
      <opor-password [(value)]="value" />
    </opor-field>`,
  }),
};

export const NewPassword: Story = {
  name: 'Creating one, with an error',
  render: () => ({
    props: { value: 'short' },
    template: `<opor-field style="max-width: 320px" label="New password" error="Use at least 12 characters">
      <opor-password autocomplete="new-password" [(value)]="value" />
    </opor-field>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'], value: 'tiger-scott-1521' },
    template: `<div style="display: flex; flex-direction: column; gap: var(--opor-space-3); max-width: 320px">
      @for (s of sizes; track s) {
        <opor-password [size]="s" [label]="'Password, ' + s" [(value)]="value" />
      }
    </div>`,
  }),
};

export const Disabled: Story = { args: { disabled: true } };
