import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporInlineEdit } from './inline-edit';

const meta: Meta<OporInlineEdit & { value: string; label: string; level: number | 'auto' | undefined; isReadOnly: boolean }> = {
  title: 'Opor UI/Inputs/InlineEdit',
  component: OporInlineEdit,
  decorators: [moduleMetadata({ imports: [OporInlineEdit] })],
  parameters: {
    docs: {
      description: {
        component:
          'A name you rename in place: a dashboard, a workflow. Reading, the name (a heading with `level`, 1 to 6 or `auto` for the level of the surface around it) and a Rename button after it; clicking the name opens the field too. Editing, an inline Input named by `label`. Enter saves and Escape cancels, and both put focus back on Rename; leaving the field saves. An empty name is refused with a message (`validate` can refuse others). It is not a form control: it renames a heading. The name takes the host\'s font.',
      },
    },
  },
  args: { value: 'Nightly batch health', label: 'Dashboard name', level: 2, isReadOnly: false, isMono: false, placeholder: '' },
  argTypes: { level: { control: 'select', options: [undefined, 1, 2, 3, 4, 5, 6, 'auto'] } },
  render: (args) => ({
    props: args,
    template: `<opor-inline-edit style="font-size: var(--opor-font-size-xl); font-weight: var(--opor-font-weight-semibold)" [label]="label" [level]="level" [value]="value" [isReadOnly]="isReadOnly" [isMono]="isMono" [placeholder]="placeholder" (save)="value = $event" />`,
  }),
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Validated: Story = {
  name: 'With a rule of its own',
  parameters: { docs: { description: { story: 'Names longer than 24 characters are refused with a message; an empty name always is.' } } },
  render: () => ({
    props: { value: 'Index review', validate: (v: string) => (v.length > 24 ? 'Keep it under 24 characters' : null) },
    template: `<opor-inline-edit label="Workflow name" [level]="3" [value]="value" [validate]="validate" (save)="value = $event" />`,
  }),
};

export const InText: Story = {
  name: 'Plain text, mono and read-only',
  render: () => ({
    props: { table: 'acme_orders_daily' },
    template: `
      <div style="display: grid; gap: var(--opor-space-3)">
        <opor-inline-edit label="Table name" isMono [value]="table" (save)="table = $event" />
        <opor-inline-edit label="Owner" value="data-platform@example.com" isReadOnly />
      </div>`,
  }),
};
