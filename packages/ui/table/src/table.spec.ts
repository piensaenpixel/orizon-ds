import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporTableHarness } from '@opor/ui/table/testing';
import { OporTable, OporTableCell, OporTableEmpty, OporTableSub, type OporTableColumn } from './table';

interface Row {
  id: number;
  sqlId: string;
  module: string;
  elapsed: string;
  status: string;
}

const columns: OporTableColumn[] = [
  { key: 'sqlId', label: 'SQL_ID', primary: true, rowHeader: true, isMono: true },
  { key: 'module', label: 'Module' },
  { key: 'elapsed', label: 'Elapsed', align: 'end' },
  { key: 'status', label: 'Status' },
];

@Component({
  imports: [OporTable, OporTableCell, OporTableSub, OporTableEmpty],
  template: `
    <opor-table
      [columns]="columns"
      [rows]="rows()"
      caption="Top SQL"
      [isClickable]="clickable()"
      [isRowSelected]="isSelected"
      (rowClick)="opened.push($event.row.sqlId)"
    >
      <ng-template oporTableCell="status" let-row><button type="button" class="status">{{ row.status }}</button></ng-template>
      <ng-template oporTableSub let-row>{{ row.module }} schema</ng-template>
    </opor-table>
    <opor-table [columns]="columns" [rows]="[]" caption="Empty" />
    <opor-table [columns]="columns" [rows]="[]" caption="Custom empty"><ng-template oporTableEmpty>No SQL ran in the last hour.</ng-template></opor-table>
  `,
})
class Host {
  readonly columns = columns;
  readonly clickable = signal(true);
  readonly rows = signal<Row[]>([
    { id: 1, sqlId: 'g0dq3zh1x8k2p', module: 'BILLING_BATCH', elapsed: '22.4 s', status: 'Regressed' },
    { id: 2, sqlId: '7hy2k9c0pq1mz', module: 'ORDERS_API', elapsed: '1.2 s', status: 'Watching' },
  ]);
  readonly isSelected = (row: Row) => row.id === 2;
  readonly opened: string[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporTable', () => {
  it('headers, a hidden caption, plain cells, cell templates, row headers and the sub line', async () => {
    const { loader, el } = await setup();
    const table = await loader.getHarness(OporTableHarness.with({ caption: 'Top SQL' }));
    expect(await table.getHeaderTexts()).toEqual(['SQL_ID', 'Module', 'Elapsed', 'Status']);
    expect(await table.getCellTexts()).toEqual([
      ['g0dq3zh1x8k2p', 'BILLING_BATCH', '22.4 s', 'Regressed'],
      ['7hy2k9c0pq1mz', 'ORDERS_API', '1.2 s', 'Watching'],
    ]);
    expect(el.querySelectorAll('tbody th[scope=row]')).toHaveLength(2);
    expect(el.querySelector('tbody th .sub')?.textContent?.trim()).toBe('BILLING_BATCH schema');
    expect(el.querySelector('tbody td[data-align=end]')?.textContent?.trim()).toBe('22.4 s');
  });

  it('clickable: the primary cell is a link button; the row opens, a control inside a cell does not', async () => {
    const { host, loader, el } = await setup();
    const table = await loader.getHarness(OporTableHarness.with({ caption: 'Top SQL' }));
    const [first, second] = await table.getRows();
    expect(await first.isClickable()).toBe(true);
    await first.open();
    expect(host.opened).toEqual(['g0dq3zh1x8k2p']);
    await second.click();
    expect(host.opened).toEqual(['g0dq3zh1x8k2p', '7hy2k9c0pq1mz']);
    (el.querySelector('.status') as HTMLElement).click();
    expect(host.opened).toHaveLength(2);
    expect(await second.isSelected()).toBe(true);
    expect((await table.getRows({ selected: true })).length).toBe(1);
  });

  it('not clickable: no links, and clicking a row does nothing', async () => {
    const { fixture, host, loader } = await setup();
    host.clickable.set(false);
    await fixture.whenStable();
    const table = await loader.getHarness(OporTableHarness.with({ caption: 'Top SQL' }));
    const [first] = await table.getRows();
    await first.click();
    expect(host.opened).toEqual([]);
    await expect(first.open()).rejects.toThrow('has no link');
  });

  it('with no rows it says "Nothing to show", or shows the oporTableEmpty template, across every column', async () => {
    const { loader, el } = await setup();
    const empty = await loader.getHarness(OporTableHarness.with({ caption: 'Empty' }));
    expect(await empty.isEmpty()).toBe(true);
    expect(await empty.getEmptyText()).toBe('Nothing to show');
    const custom = await loader.getHarness(OporTableHarness.with({ caption: 'Custom empty' }));
    expect(await custom.getEmptyText()).toBe('No SQL ran in the last hour.');
    expect(el.querySelector('tr.empty td')?.getAttribute('colspan')).toBe('4');
  });

  it('updates a cell template in place when the row changes', async () => {
    const { fixture, host, el } = await setup();
    host.rows.update((rows) => [{ ...rows[0], status: 'Fixed' }, rows[1]]);
    await fixture.whenStable();
    expect(el.querySelector('.status')?.textContent?.trim()).toBe('Fixed');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
