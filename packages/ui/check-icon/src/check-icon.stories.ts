import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporListRow, OporListRows } from '@opor/ui/list-row';
import { OporCheckIcon, type OporCheckState } from './check-icon';

type Args = { state: OporCheckState; label: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Labels/CheckIcon',
  component: OporCheckIcon,
  decorators: [moduleMetadata({ imports: [OporCheckIcon, OporListRows, OporListRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'The result of one check as an icon: `ok` a check, `fail` an X, `run` a spinner, `pending` an empty ring. The shape changes with the state, not only the colour. Decorative by default: say the result in words next to it. `label` ("Passed") makes it an image with that name, for an icon that stands alone.',
      },
    },
  },
  argTypes: { state: { control: 'inline-radio', options: ['ok', 'fail', 'run', 'pending'] } },
  args: { state: 'ok', label: 'Passed' },
  render: (args) => ({ props: args, template: `<opor-check-icon [state]="state" [label]="label" />` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const InAList: Story = {
  name: 'In a list of checks',
  parameters: {
    docs: {
      description: { story: 'Static ListRows: the CheckIcon in `[slot=start]` and the result in words in `meta`, so the icon stays decorative.' },
    },
  },
  render: () => ({
    props: {
      checks: [
        { state: 'ok', title: 'Listener reachable', result: 'Passed' },
        { state: 'fail', title: 'Grants on DBA_HIST views', result: 'Failed' },
        { state: 'run', title: 'Reading AWR snapshots', result: 'Running' },
        { state: 'pending', title: 'Load first tables', result: 'Not run yet' },
      ],
    },
    template: `
      <opor-list-rows label="Connection checks" style="max-width: 420px">
        @for (c of checks; track c.title) {
          <opor-list-row isStatic [title]="c.title" [meta]="c.result"><opor-check-icon slot="start" [state]="c.state" /></opor-list-row>
        }
      </opor-list-rows>`,
  }),
};
