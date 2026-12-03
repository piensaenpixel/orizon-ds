import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporButton } from '@opor/ui/button';
import { OporCard } from '@opor/ui/card';
import { OporStepList, OporStepListItem, type OporStepListVariant, type OporStepStatus } from './index';

type Args = { label: string; variant: OporStepListVariant; isNumbered: boolean; isPendingDimmed: boolean; isLive: boolean };

const statuses: OporStepStatus[] = ['pending', 'running', 'done', 'warning', 'error', 'skipped', 'locked'];

const meta: Meta<Args> = {
  title: 'Opor UI/Data/StepList',
  component: OporStepList,
  subcomponents: { OporStepListItem },
  decorators: [moduleMetadata({ imports: [OporStepList, OporStepListItem, OporButton, OporCard] })],
  parameters: {
    docs: {
      description: {
        component:
          'The steps of a run or a checklist, with their status: the checks of a source, a load, the steps to get started. A list of `opor-step-list-item` named by `label`. `status` is pending, running, done, warning, error, skipped or locked: each step says it in words to screen readers ("Network, done"), and its icon changes shape, not only colour; `statusLabel` replaces the words. `[slot=detail]` goes under the title, `[slot=meta]` at the end (mono, wraps up to 40% of the row), `[slot=action]` is a control at the end. `variant="divided"` makes padded rows with lines, when the list is the whole card; `isNumbered` shows the number of a pending step; `isPendingDimmed` writes the steps not reached yet in grey. `isLive` announces each step that changes status ("Network: done"). For the steps of a wizard, use Stepper.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    variant: { control: 'inline-radio', options: ['compact', 'divided'] },
    isNumbered: { control: 'boolean' },
    isPendingDimmed: { control: 'boolean' },
    isLive: { control: 'boolean' },
  },
  args: { label: 'Connection checks', variant: 'compact', isNumbered: false, isPendingDimmed: false, isLive: false },
  render: (args) => ({
    props: args,
    template: `<opor-step-list style="max-width: 480px" [label]="label" [variant]="variant" [isNumbered]="isNumbered" [isPendingDimmed]="isPendingDimmed" [isLive]="isLive">
      <opor-step-list-item status="done">Network<span slot="detail">Reached db01.example.com:1521</span><span slot="meta">38 ms</span></opor-step-list-item>
      <opor-step-list-item status="done">Credentials<span slot="meta">ORIZON_RO</span></opor-step-list-item>
      <opor-step-list-item status="warning">Privileges<span slot="detail">SELECT_CATALOG_ROLE is missing: AWR history will not load.</span></opor-step-list-item>
      <opor-step-list-item status="running">Views</opor-step-list-item>
      <opor-step-list-item status="pending">Load</opor-step-list-item>
    </opor-step-list>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Statuses: Story = {
  name: 'Every status',
  render: () => ({
    props: { statuses },
    template: `<opor-step-list style="max-width: 480px" label="Every status">
      @for (s of statuses; track s) {
        <opor-step-list-item [status]="s">A step that is {{ s }}</opor-step-list-item>
      }
    </opor-step-list>`,
  }),
};

export const Divided: Story = {
  name: 'Divided, the whole card',
  render: () => ({
    template: `<opor-card style="display: block; max-width: 520px" title="Load per source">
      <opor-step-list label="Load per source" variant="divided">
        <opor-step-list-item status="done">AWR snapshots<span slot="detail">30 days, 1,440 snapshots</span><span slot="meta">2.1 GB</span></opor-step-list-item>
        <opor-step-list-item status="running" statusLabel="loading, 3 of 5 tables">ASH samples<span slot="meta">3 / 5</span></opor-step-list-item>
        <opor-step-list-item status="error">Exadata metrics<span slot="detail">ORA-00942: table or view does not exist. Grant SELECT on V$CELL_STATE.</span></opor-step-list-item>
        <opor-step-list-item status="skipped">Data Guard<span slot="detail">Not configured on this database</span></opor-step-list-item>
      </opor-step-list>
    </opor-card>`,
  }),
};

export const GetStarted: Story = {
  name: 'Numbered, with actions',
  render: () => ({
    template: `<opor-card style="display: block; max-width: 520px" title="Get started">
      <opor-step-list label="Get started" variant="divided" isNumbered isPendingDimmed>
        <opor-step-list-item status="done">Install the agent</opor-step-list-item>
        <opor-step-list-item status="pending">Connect a database<span slot="detail">Oracle 12c or later</span><button slot="action" opor-button size="sm" variant="primary">Connect</button></opor-step-list-item>
        <opor-step-list-item status="pending">Invite your team</opor-step-list-item>
        <opor-step-list-item status="locked">Review the first assessment</opor-step-list-item>
      </opor-step-list>
    </opor-card>`,
  }),
};

export const Live: Story = {
  name: 'Live: announces changes',
  parameters: { docs: { description: { story: 'Click "Next" to move the run on: each change is announced in the polite live region.' } } },
  render: () => ({
    props: {
      at: 0,
      names: ['Network', 'Credentials', 'Views', 'Load'],
      next() {
        this['at'] = (this['at'] + 1) % 5;
      },
      status(i: number, at: number): OporStepStatus {
        return i < at ? 'done' : i === at ? 'running' : 'pending';
      },
    },
    template: `<div style="display: flex; flex-direction: column; gap: var(--opor-space-3); max-width: 480px">
      <opor-step-list label="Assessment steps" isLive isPendingDimmed>
        @for (n of names; track n; let i = $index) {
          <opor-step-list-item [status]="status(i, at)">{{ n }}</opor-step-list-item>
        }
      </opor-step-list>
      <div><button opor-button size="sm" (click)="next()">Next</button></div>
    </div>`,
  }),
};
