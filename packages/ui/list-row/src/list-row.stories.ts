import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideDatabase, LucideEllipsis, LucideFileSearch, LucideGauge, LucideWorkflow } from '@lucide/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporStatusDot } from '@opor/ui/status';
import { OporListRow } from './list-row';
import { OporListRows } from './list-rows';
import { OporTemplateCard } from './template-card';

type Args = OporListRow & { variant: 'plain' | 'divided' | 'boxed'; selected: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Data/ListRow and TemplateCard',
  component: OporListRow,
  subcomponents: { OporListRows, OporTemplateCard },
  decorators: [
    moduleMetadata({
      imports: [OporListRow, OporListRows, OporTemplateCard, OporBadge, OporIconButton, OporStatusDot, LucideDatabase, LucideEllipsis, LucideFileSearch, LucideGauge, LucideWorkflow],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'ListRow is one item of a list: a start in `[slot=start]` (an icon, or a status dot said in words with `startLabel`; `tone` colours it and `isTile` puts it in a tinted tile), the `title`, a `description` under it and a `meta` on the end side (`[slot=meta]` for a Badge). It is a link with `href`, a button when you listen to `(activate)`, and static text with `isStatic`. `selected` makes a button row a toggle (aria-pressed): a background, medium weight and a check, never a coloured edge; `current` marks where you are (aria-current). A control goes in `[slot=end]`, beside the row, never inside it. A title that is cut shows its whole text in a tooltip, only while cut. ListRows groups them in a list: `plain`, `divided` (hairlines) or `boxed` (a frame each). TemplateCard is a card to start from: an icon, the title, meta, a decorative preview and a description.',
      },
    },
  },
  args: { title: 'Nightly index review', description: 'Every day at 06:00', meta: '2 min ago', selected: false, size: 'md', tone: 'neutral', isTile: false, isWrapped: false, variant: 'boxed' },
  argTypes: {
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    tone: { control: 'select', options: ['neutral', 'green', 'amber', 'red', 'violet', 'blue'] },
    variant: { control: 'inline-radio', options: ['plain', 'divided', 'boxed'] },
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="max-width: 420px">
        <opor-list-rows [variant]="variant" label="Workflows">
          <opor-list-row [title]="title" [description]="description" [meta]="meta" [tone]="tone" [isTile]="isTile" [size]="size" [isWrapped]="isWrapped" [selected]="selected" (activate)="selected = !selected">
            <svg slot="start" lucideWorkflow></svg>
          </opor-list-row>
        </opor-list-rows>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Variants: Story = {
  name: 'Plain, divided and boxed',
  render: () => ({
    template: `
      <div style="display: grid; gap: var(--opor-space-6); max-width: 420px">
        @for (v of ['plain', 'divided', 'boxed']; track v) {
          <opor-list-rows [variant]="$any(v)" [label]="v + ' list'">
            <opor-list-row title="ACME_PROD" description="Oracle 19c · eu-west-1" isTile href="#"><svg slot="start" lucideDatabase></svg></opor-list-row>
            <opor-list-row title="Query 4f2a takes 22x longer" description="Behaviour change" tone="red" isStatic>
              <svg slot="start" lucideFileSearch></svg>
              <opor-badge slot="meta" tone="red">New</opor-badge>
            </opor-list-row>
            <opor-list-row title="Nightly index review" description="Every day at 06:00" isStatic>
              <button opor-icon-button slot="end" label="More actions for Nightly index review"><svg slot="icon" lucideEllipsis></svg></button>
            </opor-list-row>
          </opor-list-rows>
        }
      </div>`,
  }),
};

export const Picking: Story = {
  name: 'Picking (selected)',
  parameters: { docs: { description: { story: 'Click to pick. The picked row has a background, medium weight and a check, and says "pressed".' } } },
  render: () => ({
    props: { picked: 'b', items: [{ id: 'a', t: 'Response time' }, { id: 'b', t: 'Waits by class' }, { id: 'c', t: 'Redo per second' }] },
    template: `
      <div style="max-width: 360px">
        <opor-list-rows variant="divided" label="Metrics">
          @for (it of items; track it.id) {
            <opor-list-row [title]="it.t" [selected]="picked === it.id" (activate)="picked = it.id" />
          }
        </opor-list-rows>
      </div>`,
  }),
};

export const Current: Story = {
  name: 'Where you are (current)',
  render: () => ({
    template: `
      <div style="max-width: 360px">
        <opor-list-rows label="Sections">
          <opor-list-row title="Overview" href="#overview" />
          <opor-list-row title="Findings" href="#findings" [current]="true" />
          <opor-list-row title="Sources" href="#sources" />
        </opor-list-rows>
      </div>`,
  }),
};

export const StatusAndActions: Story = {
  name: 'A status dot and an action',
  render: () => ({
    template: `
      <div style="max-width: 420px">
        <opor-list-rows variant="divided" label="Tables">
          <opor-list-row title="ora_sessions" meta="2 min ago" startLabel="Running" isMono>
            <opor-status-dot slot="start" tone="green" isPulsing />
            <button opor-icon-button slot="end" label="More actions for ora_sessions"><svg slot="icon" lucideEllipsis></svg></button>
          </opor-list-row>
          <opor-list-row title="ora_sqlstats" meta="Yesterday" startLabel="Failed" isMono>
            <opor-status-dot slot="start" tone="red" />
            <button opor-icon-button slot="end" label="More actions for ora_sqlstats"><svg slot="icon" lucideEllipsis></svg></button>
          </opor-list-row>
        </opor-list-rows>
      </div>`,
  }),
};

export const LongText: Story = {
  name: 'Cut text and wrapped text',
  parameters: { docs: { description: { story: 'The first row is cut: hover it or focus it to read the whole title. The second wraps (`isWrapped`).' } } },
  render: () => ({
    template: `
      <div style="max-width: 280px">
        <opor-list-rows variant="boxed" label="Reports">
          <opor-list-row title="Weekly capacity review for the Acme data warehouse" description="Every Monday at 08:00 for the platform team" />
          <opor-list-row isWrapped title="Weekly capacity review for the Acme data warehouse" description="Every Monday at 08:00 for the platform team" />
        </opor-list-rows>
      </div>`,
  }),
};

export const TemplateCards: Story = {
  name: 'TemplateCard',
  render: () => ({
    props: { picked: 'idx' },
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--opor-space-3); max-width: 560px">
        <button opor-template-card title="Index review" description="Finds unused and missing indexes every night." meta="4 steps" [selected]="picked === 'idx'" (click)="picked = 'idx'">
          <svg slot="icon-start" lucideWorkflow></svg>
        </button>
        <button opor-template-card title="SLA watch" description="Warns when a batch job runs late." meta="3 steps" [selected]="picked === 'sla'" (click)="picked = 'sla'">
          <svg slot="icon-start" lucideGauge></svg>
        </button>
        <button opor-template-card size="sm" title="ora_sessions" isMono description="Sessions, sampled every minute.">
          <opor-badge slot="meta" tone="blue">Source</opor-badge>
        </button>
      </div>`,
  }),
};
