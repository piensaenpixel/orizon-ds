import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporCard } from '@opor/ui/card';
import { OporEmptyState } from '@opor/ui/empty-state';
import { OporStatus } from '@opor/ui/status';
import { OporTable, OporTableCell, OporTableEmpty, OporTableSub, type OporTableColumn } from './table';

const columns: OporTableColumn[] = [
  { key: 'sqlId', label: 'SQL_ID', primary: true, rowHeader: true, isMono: true },
  { key: 'module', label: 'Module' },
  { key: 'elapsed', label: 'Elapsed', align: 'end', isMono: true },
  { key: 'status', label: 'Status' },
];
const rows = [
  { id: 1, sqlId: 'g0dq3zh1x8k2p', module: 'BILLING_BATCH', elapsed: '22.4 s', tone: 'red', status: 'Regressed' },
  { id: 2, sqlId: '7hy2k9c0pq1mz', module: 'ORDERS_API', elapsed: '1.2 s', tone: 'amber', status: 'Watching' },
  { id: 3, sqlId: 'b4x1r8n2v6ty0', module: 'REPORTS', elapsed: '0.4 s', tone: 'green', status: 'Normal' },
];

type Args = OporTable & { opened: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Data/Table',
  component: OporTable,
  subcomponents: { OporTableCell, OporTableSub, OporTableEmpty },
  decorators: [moduleMetadata({ imports: [OporTable, OporTableCell, OporTableSub, OporTableEmpty, OporStatus, OporCard, OporEmptyState] })],
  parameters: {
    docs: {
      description: {
        component:
          'A real table: `columns` give the headers ({ key, label, align, width, wrap, isMono, primary, rowHeader }), `rows` the data. A cell shows `row[key]` unless a `<ng-template oporTableCell="key" let-row>` gives its content. `isClickable` makes each row open something (`(rowClick)`): the primary cell becomes a TextLink so the keyboard reaches it, and the whole row takes the click. `caption` (hidden) or `labelledBy` names the table. A wide table scrolls sideways with fades on the cut edges and takes a Tab stop. `oporTableSub` adds a line under the primary cell, `oporTableEmpty` replaces "Nothing to show". `isDense` tightens the rows; `isRowSelected` tints a row.',
      },
    },
  },
  args: { columns, rows, caption: 'Top SQL by elapsed time', isClickable: true, isDense: false },
  render: (args) => ({
    props: { ...args, opened: '', isSelected: (row: { sqlId: string }) => row.sqlId === args.opened },
    template: `
      <opor-card style="max-width: 640px">
        <opor-table [columns]="columns" [rows]="rows" [caption]="caption" [isClickable]="isClickable" [isDense]="isDense" (rowClick)="opened = $event.row.sqlId">
          <ng-template oporTableCell="status" let-row><opor-status [tone]="row.tone">{{ row.status }}</opor-status></ng-template>
        </opor-table>
      </opor-card>
      <p>{{ opened ? 'Opened ' + opened : 'Click a row or Tab to a SQL_ID' }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithSub: Story = {
  name: 'Selected row and a sub line',
  render: () => ({
    props: { columns, rows, isSelected: (row: { id: number }) => row.id === 2 },
    template: `<opor-card style="max-width: 640px">
      <opor-table [columns]="columns" [rows]="rows" caption="Top SQL" isClickable [isRowSelected]="isSelected">
        <ng-template oporTableSub let-row>{{ row.module }} · last run 06:12</ng-template>
        <ng-template oporTableCell="status" let-row><opor-status [tone]="row.tone">{{ row.status }}</opor-status></ng-template>
      </opor-table>
    </opor-card>`,
  }),
};

export const Empty: Story = {
  render: () => ({
    props: { columns },
    template: `<div class="sb-stack" style="max-width: 640px">
      <opor-card><opor-table [columns]="columns" [rows]="[]" caption="Top SQL" /></opor-card>
      <opor-card><opor-table [columns]="columns" [rows]="[]" caption="Top SQL, custom"><ng-template oporTableEmpty><opor-empty-state size="sm" title="No SQL ran in the last hour">It fills in after the next snapshot.</opor-empty-state></ng-template></opor-table></opor-card>
    </div>`,
  }),
};

export const Wide: Story = {
  name: 'Wide (scrolls with fades)',
  render: () => ({
    props: {
      columns: [
        ...columns,
        { key: 'schema', label: 'Schema' },
        { key: 'plan', label: 'Plan hash', align: 'end', isMono: true },
        { key: 'execs', label: 'Executions', align: 'end', isMono: true },
        { key: 'last', label: 'Last seen' },
      ],
      rows: rows.map((r) => ({ ...r, schema: 'APP_OWNER', plan: '3412987650', execs: '18,204', last: 'Today 06:12' })),
    },
    template: `<opor-card style="max-width: 420px"><opor-table [columns]="columns" [rows]="rows" caption="Top SQL, every column" isDense /></opor-card>`,
  }),
};

export const KeyValue: Story = {
  name: 'Key and value',
  render: () => ({
    props: {
      columns: [
        { key: 'k', label: 'Setting', rowHeader: true },
        { key: 'v', label: 'Value', wrap: true, maxWidth: 320 },
      ],
      rows: [
        { id: 'host', k: 'Host', v: 'prod-acme-01.db.example.internal' },
        { id: 'service', k: 'Service name', v: 'PRODACME01_RW' },
        { id: 'note', k: 'Note', v: 'Read-only user with SELECT on the V$ and DBA_HIST views Orizon reads.' },
      ],
    },
    template: `<opor-card style="max-width: 560px"><opor-table [columns]="columns" [rows]="rows" caption="Connection" /></opor-card>`,
  }),
};
