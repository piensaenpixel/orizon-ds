import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporCopyInline, type OporCopyInlineSize } from './copy-inline';

type Args = { text: string; label: string; size: OporCopyInlineSize };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/CopyInline',
  component: OporCopyInline,
  decorators: [moduleMetadata({ imports: [OporCopyInline, OporField] })],
  parameters: {
    docs: {
      description: {
        component:
          'A read-only value on one line (a connection string, a SQL_ID, an API key) with a button to copy it. `text` is shown in mono and copied as is; a long one is cut with an ellipsis. `label` names the button (default "Copy"); `describedBy` points at text that says more. Only a copy that worked turns the icon into a check and announces "Copied"; one that failed shows a red toast (mount the Toaster) that says to copy by hand. Inside a Field it is a group named by the label. `size`: xs, sm, md (default, 32px like an Input), lg.',
      },
    },
  },
  argTypes: {
    text: { control: 'text' },
    label: { control: 'text' },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
  },
  args: { text: 'db01.example.com:1521/ORCLPDB1', label: 'Copy connection string', size: 'md' },
  render: (args) => ({
    props: args,
    template: `<opor-copy-inline style="max-width: 384px" [text]="text" [label]="label" [size]="size" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div style="display: flex; flex-direction: column; gap: var(--opor-space-3); max-width: 384px">
      @for (s of sizes; track s) {
        <opor-copy-inline [size]="s" text="9babjv8yq8ru3" [label]="'Copy SQL_ID, ' + s" />
      }
    </div>`,
  }),
};

export const InField: Story = {
  name: 'In a Field, with a hint',
  render: () => ({
    template: `<opor-field style="max-width: 384px" label="API key" hint="Copy the key now: you won't see it again.">
      <opor-copy-inline text="oz_live_4f9a2c7e1b8d4e6fa0c3" label="Copy API key" />
    </opor-field>`,
  }),
};

export const Long: Story = {
  name: 'A long value',
  render: () => ({
    template: `<opor-copy-inline style="max-width: 260px" label="Copy JDBC URL" text="jdbc:oracle:thin:@(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=db01.example.com)(PORT=1521))(CONNECT_DATA=(SERVICE_NAME=ORCLPDB1)))" />`,
  }),
};
