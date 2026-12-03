import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucidePlus } from '@lucide/angular';
import { OporChip, OporChipCheck, OporChipGroup, OporChipTag } from './chip';

type Args = OporChip & { text: string; variant: 'filter' | 'action'; selected: boolean; disabled: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Labels/Chip',
  component: OporChip,
  subcomponents: { OporChipCheck, OporChipTag, OporChipGroup },
  decorators: [moduleMetadata({ imports: [OporChip, OporChipCheck, OporChipTag, OporChipGroup, LucidePlus] })],
  parameters: {
    docs: {
      description: {
        component:
          '`button[opor-chip]`: `filter` for filter rows (`selected`, an optional `count`; a toggle button with aria-pressed) or `action` for suggestions that add something. `button[opor-chip-check]` is a selectable chip with a check (a checkbox and a form control). `opor-chip-tag` is a static chip with its own remove button, named “Remove …” (`removeLabel` when the text is not plain); focus moves to the next remove button after removing. `opor-chip-group` is a named row with one Tab stop: the arrows move between its chips. `isFloating` makes a chip opaque with a 1px ring, over the canvas. Selected is shown with the text colour, weight and a ring, never a bar on the side.',
      },
    },
  },
  argTypes: { variant: { control: 'inline-radio', options: ['filter', 'action'] } },
  args: { text: 'Top consumer', variant: 'filter', selected: false, count: 4, isFloating: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<button opor-chip [variant]="variant" [selected]="selected" [count]="count" [isFloating]="isFloating" [disabled]="disabled">{{ text }}</button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Group: Story = {
  name: 'ChipGroup of filters',
  parameters: {
    docs: { description: { story: 'A row named by `label` (`isLabelVisible` writes it before the chips). One Tab stop: the arrows move, a click selects. They wrap when they do not fit.' } },
  },
  render: () => ({
    props: {
      v: 'all',
      opts: [
        ['all', 'All', 14],
        ['top', 'Top consumer', 5],
        ['change', 'Behavior change', 6],
        ['none', 'No clear cause', 3],
      ],
    },
    template: `<opor-chip-group label="Reason" isLabelVisible style="max-width: 480px">
      @for (o of opts; track o[0]) { <button opor-chip [selected]="v === o[0]" [count]="o[2]" (click)="v = o[0]">{{ o[1] }}</button> }
    </opor-chip-group>`,
  }),
};

export const Action: Story = {
  render: () => ({ template: `<button opor-chip variant="action"><svg slot="icon-start" lucidePlus></svg>Add Jira output</button>` }),
};

export const Check: Story = {
  name: 'Check chips',
  render: () => ({
    props: { dbs: ['PROD-01', 'PROD-02', 'DWH'], on: { 'PROD-01': true } as Record<string, boolean> },
    template: `<opor-chip-group label="Databases">
      @for (d of dbs; track d) { <button opor-chip-check [(isChecked)]="on[d]">{{ d }}</button> }
      <button opor-chip-check disabled>ARCHIVE</button>
    </opor-chip-group>`,
  }),
};

export const Tags: Story = {
  name: 'Tag chips (remove)',
  render: () => ({
    props: { to: ['dba@example.com', 'oncall@example.com', 'grace@example.com'] },
    template: `<div class="sb-row">
      @for (m of to; track m) { <opor-chip-tag (remove)="to = to.filter(x => x !== m)">{{ m }}</opor-chip-tag> }
      @if (!to.length) { <span>All removed</span> }
    </div>`,
  }),
};

export const Floating: Story = {
  render: () => ({
    template: `<div class="sb-row" style="padding: var(--opor-space-4); border-radius: var(--opor-radius-md); background: var(--opor-color-background-page)">
      <button opor-chip isFloating variant="action"><svg slot="icon-start" lucidePlus></svg>ora_sqlstats</button>
      <button opor-chip isFloating variant="action"><svg slot="icon-start" lucidePlus></svg>ora_ash_samples</button>
      <button opor-chip-check isFloating>PROD-01</button>
      <opor-chip-tag isFloating removeLabel="Remove PROD_ACME_01">PROD_ACME_01</opor-chip-tag>
    </div>`,
  }),
};
