import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporListRowHarness, OporListRowsHarness, OporTemplateCardHarness } from '@opor/ui/list-row/testing';
import { OporListRow } from './list-row';
import { OporListRows } from './list-rows';
import { OporTemplateCard } from './template-card';

@Component({
  imports: [OporListRows, OporListRow, OporTemplateCard],
  template: `
    <opor-list-rows variant="divided" label="Databases">
      <opor-list-row class="pick" title="ACME_PROD" description="Oracle 19c" [selected]="selected()" (activate)="clicks.set(clicks() + 1)" />
      <opor-list-row class="link" title="Findings" href="#/findings" [current]="true" />
      <opor-list-row class="off" title="Archive" href="#/archive" disabled (activate)="clicks.set(clicks() + 1)" />
      <opor-list-row class="chev" title="Plans" [selected]="true" hasChevron />
      <opor-list-row class="static" isStatic title="Load finished" tone="green" isTile>
        <svg slot="start" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>
        <button type="button" slot="end">Open</button>
      </opor-list-row>
      <opor-list-row class="act" title="ora_sessions" meta="2 min ago" startLabel="Running" isMono>
        <span slot="start" class="dot"></span>
        <span slot="meta">New</span>
        <button type="button" slot="end">Analyze</button>
      </opor-list-row>
    </opor-list-rows>
    <div style="width: 120px">
      <opor-list-row class="long" [title]="longTitle()" />
    </div>
    <button opor-template-card title="Load health" description="Last load per source" meta="6 charts" [selected]="cardSelected()">
      <span class="preview">chart</span>
    </button>
  `,
})
class Host {
  readonly selected = signal(false);
  readonly clicks = signal(0);
  readonly cardSelected = signal(true);
  readonly longTitle = signal('Short');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporListRows and OporListRow', () => {
  it('a list named by its label; each row is a list item', async () => {
    const { loader, el } = await setup();
    const list = await loader.getHarness(OporListRowsHarness);
    expect(await list.getLabel()).toBe('Databases');
    expect(await list.getVariant()).toBe('divided');
    expect((await list.getItems()).length).toBe(6);
    expect(el.querySelector('opor-list-rows')?.getAttribute('role')).toBe('list');
    expect(el.querySelector('opor-list-row.pick')?.getAttribute('role')).toBe('listitem');
    expect(el.querySelector('opor-list-row.long')?.hasAttribute('role')).toBe(false);
  });

  it('selected makes it a toggle (aria-pressed) with a background, medium weight and a check; no chevron', async () => {
    const { fixture, host, loader, el } = await setup();
    const row = await loader.getHarness(OporListRowHarness.with({ title: 'ACME_PROD' }));
    expect(await row.getKind()).toBe('button');
    expect(await row.isSelectable()).toBe(true);
    expect(await row.isSelected()).toBe(false);
    expect(await row.hasChevron()).toBe(false);
    expect(await row.getDescription()).toBe('Oracle 19c');
    await row.click();
    expect(host.clicks()).toBe(1);
    host.selected.set(true);
    await fixture.whenStable();
    expect(await row.isSelected()).toBe(true);
    expect(await row.hasCheck()).toBe(true);
    expect(el.querySelector('opor-list-row.pick')?.hasAttribute('data-on')).toBe(true);
    expect((await loader.getAllHarnesses(OporListRowHarness.with({ selected: true }))).length).toBe(2);
  });

  it('a link takes aria-current (page), a check (not only a background) and a chevron; the host has no native title', async () => {
    const { loader, el } = await setup();
    const link = await loader.getHarness(OporListRowHarness.with({ title: 'Findings' }));
    expect(await link.getKind()).toBe('link');
    expect(await link.getCurrent()).toBe('page');
    expect(await link.hasCheck()).toBe(true);
    expect(await link.hasChevron()).toBe(true);
    expect(el.querySelector('opor-list-row.link a.entry')?.getAttribute('href')).toBe('#/findings');
    expect(el.querySelector('opor-list-row.link')?.hasAttribute('title')).toBe(false);
  });

  it('a disabled link row is aria-disabled, out of the tab order and does not navigate or emit', async () => {
    const { host, el } = await setup();
    const a = el.querySelector('opor-list-row.off a.entry') as HTMLAnchorElement;
    expect(a.getAttribute('aria-disabled')).toBe('true');
    expect(a.getAttribute('tabindex')).toBe('-1');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(host.clicks()).toBe(0);
  });

  it('a selected row with an explicit chevron keeps its check', async () => {
    const { loader } = await setup();
    const row = await loader.getHarness(OporListRowHarness.with({ title: 'Plans' }));
    expect(await row.hasCheck()).toBe(true);
    expect(await row.hasChevron()).toBe(true);
  });

  it('a static row is a div with its control inside; no chevron', async () => {
    const { loader, el } = await setup();
    const row = await loader.getHarness(OporListRowHarness.with({ title: 'Load finished' }));
    expect(await row.getKind()).toBe('static');
    expect(await row.hasChevron()).toBe(false);
    expect(await row.getEndText()).toBe('Open');
    expect(el.querySelector('opor-list-row.static div.entry .end button')).not.toBeNull();
    expect(el.querySelector('opor-list-row.static')?.getAttribute('data-tone')).toBe('green');
  });

  it('the control in [slot=end] sits beside the row, never inside it; the start is hidden and startLabel says it', async () => {
    const { loader, el } = await setup();
    const row = await loader.getHarness(OporListRowHarness.with({ title: 'ora_sessions' }));
    const host = el.querySelector('opor-list-row.act') as HTMLElement;
    const button = host.querySelector('button.entry') as HTMLButtonElement;
    expect(button.textContent).not.toContain('Analyze');
    expect(host.querySelector(':scope > .end button')?.textContent).toBe('Analyze');
    expect(host.hasAttribute('data-has-end')).toBe(true);
    expect(button.querySelector('.start')?.getAttribute('aria-hidden')).toBe('true');
    expect(await row.getText()).toBe('Running: ora_sessions2 min agoNew');
    expect(await row.getMeta()).toBe('2 min ago');
  });

  it('only a cut title gets the tooltip', async () => {
    const { fixture, host, loader, el } = await setup();
    const row = await loader.getHarness(OporListRowHarness.with({ title: 'Short' }));
    expect(await row.isCut()).toBe(false);
    // jsdom does no layout: fake a title wider than its box
    const title = el.querySelector('opor-list-row.long .title') as HTMLElement;
    Object.defineProperty(title, 'scrollWidth', { configurable: true, value: 400 });
    Object.defineProperty(title, 'clientWidth', { configurable: true, value: 100 });
    host.longTitle.set('A very long workflow name that does not fit');
    await fixture.whenStable();
    expect(await row.isCut()).toBe(true);
    expect(el.querySelector('opor-list-row.long button.entry')?.hasAttribute('data-opor-tooltip')).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});

describe('OporTemplateCard', () => {
  it('one button named by its title and meta, described by its description, the preview hidden', async () => {
    const { fixture, host, loader, el } = await setup();
    const card = await loader.getHarness(OporTemplateCardHarness.with({ title: 'Load health' }));
    expect(await card.isSelected()).toBe(true);
    expect(await card.getMeta()).toBe('6 charts');
    expect(await card.getDescription()).toBe('Last load per source');
    const button = el.querySelector('button.opor-template-card') as HTMLButtonElement;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.hasAttribute('title')).toBe(false);
    expect(el.querySelector(`#${button.getAttribute('aria-describedby')}`)?.textContent).toBe('Last load per source');
    expect(button.querySelector('.preview')?.getAttribute('aria-hidden')).toBe('true');
    host.cardSelected.set(false);
    await fixture.whenStable();
    expect(await card.isSelected()).toBe(false);
  });
});
