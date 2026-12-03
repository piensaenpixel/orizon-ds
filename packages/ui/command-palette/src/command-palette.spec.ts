import { Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporCommandPaletteHarness } from '@opor/ui/command-palette/testing';
import type { OporCommandGroup, OporCommandItem } from '@opor/primitives/command-palette';
import { OporCommandPalette, OporCommandPaletteIcon } from './command-palette';

const ALL: OporCommandGroup[] = [
  {
    title: 'Detections',
    items: [
      { id: 'unused', label: 'Unused indexes', meta: 'Indexes' },
      { id: 'full', label: 'Full scans', meta: 'Plans' },
      { id: 'locked', label: 'Locked accounts', isDisabled: true },
    ],
  },
  { title: 'Workflows', items: [{ id: 'nightly', label: 'Nightly load', meta: 'Every day 06:00' }] },
];

@Component({
  imports: [OporCommandPalette, OporCommandPaletteIcon],
  template: `
    <button type="button" class="opener" (click)="open.set(true)">Search</button>
    <opor-command-palette [isOpen]="open()" (isOpenChange)="changes.push($event); open.set($event)" [(query)]="query" [groups]="groups()" (itemSelect)="picked.push($event)">
      <ng-template oporCommandPaletteIcon let-item><svg class="ico" [attr.data-id]="item.id"></svg></ng-template>
    </opor-command-palette>
  `,
})
class Host {
  readonly open = signal(false);
  readonly query = signal('');
  readonly groups = computed(() => {
    const q = this.query().toLowerCase();
    return ALL.map((g) => ({ ...g, items: g.items.filter((it) => it.label.toLowerCase().includes(q)) }));
  });
  readonly changes: boolean[] = [];
  readonly picked: OporCommandItem[] = [];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const settle = async () => {
    await fixture.whenStable();
    await wait(0);
    await fixture.whenStable();
  };
  const host = fixture.componentInstance;
  const open = async () => {
    (document.querySelector('.opener') as HTMLElement).focus();
    host.open.set(true);
    await settle();
  };
  return { fixture, host, settle, open, palette: await loader.getHarness(OporCommandPaletteHarness.with()) };
}

describe('OporCommandPalette', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('a modal dialog named "Search" with a combobox over a listbox of results in groups', async () => {
    const { palette, open } = await setup();
    expect(await palette.isOpen()).toBe(false);
    await open();
    expect(await palette.isOpen()).toBe(true);
    expect(await palette.getLabel()).toBe('Search');
    expect(await palette.getGroupTitles()).toEqual(['Detections', 'Workflows']);
    const input = document.activeElement as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-label')).toBe('Search');
    expect(input.placeholder).toBe('Search…');
    const list = document.getElementById(input.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(list.getAttribute('role')).toBe('listbox');
    const items = await palette.getItems();
    expect(items.length).toBe(4);
    expect(await items[0].getMeta()).toBe('Indexes');
    expect(await items[0].isActive()).toBe(true);
    expect(input.getAttribute('aria-activedescendant')).toBe(await items[0].getId());
    expect(document.querySelectorAll('.icon .ico').length).toBe(4);
    expect(await (await palette.getItems({ text: 'Locked accounts' }))[0].isDisabled()).toBe(true);
  });

  it('Up and Down move the active result and skip disabled ones; Enter picks it and closes', async () => {
    const { palette, open, host, settle } = await setup();
    await open();
    await palette.sendKeys(TestKey.DOWN_ARROW);
    expect(await (await palette.getActive())?.getText()).toBe('Full scans');
    await palette.sendKeys(TestKey.DOWN_ARROW);
    expect(await (await palette.getActive())?.getText()).toBe('Nightly load');
    await palette.sendKeys(TestKey.DOWN_ARROW);
    expect(await (await palette.getActive())?.getText()).toBe('Nightly load');
    await palette.sendKeys(TestKey.UP_ARROW);
    expect(await (await palette.getActive())?.getText()).toBe('Full scans');
    await palette.sendKeys(TestKey.ENTER);
    await settle();
    await wait(200);
    expect(host.picked.map((it) => it.id)).toEqual(['full']);
    expect(host.changes).toEqual([false]);
    expect(await palette.isOpen()).toBe(false);
    expect(document.activeElement?.classList).toContain('opener');
  });

  it('typing updates the query and the active result goes back to the first; no results says so', async () => {
    const { palette, open, host } = await setup();
    await open();
    await palette.sendKeys(TestKey.DOWN_ARROW);
    await palette.search('night');
    expect(host.query()).toBe('night');
    const items = await palette.getItems();
    expect(items.length).toBe(1);
    expect(await items[0].isActive()).toBe(true);
    await palette.search('zzz');
    expect(await palette.getItems()).toEqual([]);
    expect(await palette.getEmptyText()).toBe('No results');
  });

  it('a click picks a result; a disabled one does nothing', async () => {
    const { palette, open, host, settle } = await setup();
    await open();
    await palette.select({ text: 'Locked accounts' });
    expect(host.picked).toEqual([]);
    await palette.select({ text: 'Nightly load' });
    await settle();
    expect(host.picked.map((it) => it.id)).toEqual(['nightly']);
    await expect(palette.select({ text: 'Nope' })).rejects.toThrow('text: "Nope"');
  });

  it('Escape closes it and focus goes back', async () => {
    const { palette, open, host, settle } = await setup();
    await open();
    await palette.close();
    await settle();
    await wait(200);
    expect(host.changes).toEqual([false]);
    expect(document.activeElement?.classList).toContain('opener');
  });

  it('announces the count once typing pauses, not when it opens', async () => {
    const { palette, open } = await setup();
    const announce = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    await open();
    await wait(600);
    expect(announce).not.toHaveBeenCalled();
    await palette.search('s');
    await wait(100);
    expect(announce).not.toHaveBeenCalled();
    await wait(600);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce.mock.calls[0][0]).toBe('3 results');
    await palette.search('zzz');
    await wait(600);
    expect(announce.mock.calls[announce.mock.calls.length - 1][0]).toBe('No results');
  });

  it('has no axe violations while open', async () => {
    const { open } = await setup();
    await open();
    await expect(document.querySelector('[role="dialog"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
