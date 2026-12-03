import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestKey } from '@angular/cdk/testing';
import { OporTabPanelHarness, OporTabsHarness } from '@opor/ui/tabs/testing';
import { OporTab, OporTabPanel, OporTabs } from './tabs';

@Component({
  imports: [OporTabs, OporTab, OporTabPanel],
  template: `
    <opor-tabs #tabs label="Database views" [(value)]="view">
      <button opor-tab value="findings"><svg slot="icon-start" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>Findings</button>
      <button opor-tab value="alerts" disabled>Alerts</button>
      <button opor-tab value="sources">Sources</button>
    </opor-tabs>
    <opor-tab-panel [tabs]="tabs">
      @if (view() === 'findings') {
        <p>3 findings</p>
      } @else {
        <p>30 sources</p>
      }
    </opor-tab-panel>
  `,
})
class Host {
  readonly view = signal('findings');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporTabs, OporTab and OporTabPanel', () => {
  it('a named list; the selected tab is the one Tab stop, and the panel is named by it', async () => {
    const { loader, el } = await setup();
    const tabs = await loader.getHarness(OporTabsHarness.with({ label: 'Database views' }));
    expect(await Promise.all((await tabs.getItems()).map((t) => t.getText()))).toEqual(['Findings', 'Alerts', 'Sources']);
    const selected = await tabs.getSelected();
    expect(await selected?.getText()).toBe('Findings');
    expect(await selected?.isTabStop()).toBe(true);
    const panel = await loader.getHarness(OporTabPanelHarness);
    expect(await panel.getText()).toBe('3 findings');
    expect(await panel.getLabelledBy()).toBe(el.querySelector('[opor-tab]')?.id);
    expect(el.querySelector('[slot=icon-start]')?.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('select() and the arrows write [(value)]; a disabled tab is skipped by select and never selected', async () => {
    const { fixture, host, loader } = await setup();
    const tabs = await loader.getHarness(OporTabsHarness);
    await tabs.select({ text: 'Sources' });
    expect(host.view()).toBe('sources');
    await fixture.whenStable();
    const panel = await loader.getHarness(OporTabPanelHarness);
    expect(await panel.getText()).toBe('30 sources');
    await tabs.select({ text: 'Alerts' });
    expect(host.view()).toBe('sources');
    const [sources] = await tabs.getItems({ text: 'Sources' });
    await sources.press(TestKey.HOME);
    expect(host.view()).toBe('findings');
    const [disabled] = await tabs.getItems({ disabled: true });
    expect(await disabled.getText()).toBe('Alerts');
    await expect(tabs.select({ text: 'Nope' })).rejects.toThrow('no tab matches');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
