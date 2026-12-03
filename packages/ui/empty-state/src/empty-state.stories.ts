import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideInbox, LucidePlus } from '@lucide/angular';
import { OporButton } from '@opor/ui/button';
import { OporCard } from '@opor/ui/card';
import { OporEmptyState } from './empty-state';
import { OporInput } from '@opor/ui/input';

const meta: Meta<OporEmptyState> = {
  title: 'Opor UI/Containers/EmptyState',
  component: OporEmptyState,
  decorators: [moduleMetadata({ imports: [OporEmptyState, OporButton, OporCard, OporInput, LucideInbox, LucidePlus] })],
  parameters: {
    docs: {
      description: {
        component:
          'What a list shows when it has nothing to show. `title` says what is missing, the default slot why or what to do, `[slot=actions]` the action, `[slot=icon]` an icon above. Bare inside a Card or a Table; `isFramed` puts it in a dashed frame when it fills a page or a section. `size="sm"` is a small list in a panel or card: aligned to the start, no icon. `level` (2 to 6) makes the title a heading.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    level: { control: 'inline-radio', options: [undefined, 2, 3, 4, 5, 6] },
  },
  args: { title: 'No findings yet', size: 'md', isFramed: false },
  render: (args) => ({
    props: args,
    template: `<opor-card style="max-width: 480px"><opor-empty-state [title]="title" [size]="size" [isFramed]="isFramed" [level]="level">
      <svg slot="icon" lucideInbox></svg>They appear after the first run of a workflow.
      <button opor-button variant="primary" slot="actions"><svg slot="icon-start" lucidePlus></svg>New workflow</button>
    </opor-empty-state></opor-card>`,
  }),
};
export default meta;
type Story = StoryObj<OporEmptyState>;

export const Playground: Story = {};

export const WithoutAction: Story = {
  name: 'Without an action',
  render: () => ({
    template: `<opor-card style="max-width: 480px"><opor-empty-state title="No findings yet"><svg slot="icon" lucideInbox></svg>They appear after the first run of a workflow.</opor-empty-state></opor-card>`,
  }),
};

export const Framed: Story = {
  render: () => ({
    template: `<div style="max-width: 640px"><opor-empty-state isFramed [level]="2" title="Connect your first database"><svg slot="icon" lucideInbox></svg>Orizon reads its Oracle views to find what slows it down.<button opor-button variant="primary" slot="actions"><svg slot="icon-start" lucidePlus></svg>Connect a database</button></opor-empty-state></div>`,
  }),
};

export const Small: Story = {
  render: () => ({
    template: `<opor-card style="max-width: 480px"><opor-empty-state size="sm" title="No workflows yet">Activate a detection to run it in a workflow.<button opor-button size="sm" slot="actions">Create workflow</button></opor-empty-state></opor-card>`,
  }),
};

export const Live: Story = {
  name: 'Live (a search with no results)',
  parameters: {
    docs: {
      description: {
        story: 'Keep it in the page and drive it with `isShown`; with `isLive` it is announced when it shows. It says one stable text (`liveText`, else the title), never the query.',
      },
    },
  },
  render: () => ({
    props: { q: '', all: ['ora_sqlstats', 'ora_segments', 'ora_sessions'] },
    template: `<div class="sb-stack" style="max-width: 360px">
      <input opor-input aria-label="Search sources" placeholder="Type xyz…" [value]="q" (input)="q = $any($event.target).value" />
      @for (n of all; track n) { @if (n.includes(q)) { <span>{{ n }}</span> } }
      <opor-empty-state isLive [isShown]="!all.some(n => n.includes(q))" size="sm" title="No matches">Nothing called “{{ q }}”.</opor-empty-state>
    </div>`,
  }),
};
