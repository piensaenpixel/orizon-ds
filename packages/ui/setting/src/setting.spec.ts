import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporInput } from '@opor/ui/input';
import { OporSegment, OporSegmented } from '@opor/ui/segmented';
import { OporSelect } from '@opor/ui/select';
import { OporSettingGroupHarness, OporSettingRowHarness } from '@opor/ui/setting/testing';
import { OporSettingBar, OporSettingBlock, OporSettingGroup, OporSettingRow } from './setting';

@Component({
  imports: [OporSettingGroup, OporSettingRow, OporSettingBlock, OporSettingBar, OporInput, OporSelect, OporSegmented, OporSegment],
  template: `
    <opor-setting-group title="Notifications" description="Where alerts go" isRegion>
      <button type="button" slot="actions">Test</button>
      <opor-setting-row class="toggle" title="Email" description="A daily digest" hasCard [isChecked]="on()" (isCheckedChange)="on.set($event)" />
      <opor-setting-row class="field" title="Webhook URL" description="Called on every alert"><input opor-input /></opor-setting-row>
      <opor-setting-row class="select" title="Retention" description="How long findings are kept">
        <opor-select [options]="['30 days', '90 days']" value="90 days" />
      </opor-setting-row>
      <opor-setting-row class="segmented" title="Channel">
        <opor-segmented value="Email"><button opor-segment value="Email">Email</button><button opor-segment value="Chat">Chat</button></opor-segmented>
      </opor-setting-row>
      <opor-setting-row class="action" title="API key" description="Shown once">
        <button type="button">Rotate key</button>
      </opor-setting-row>
      <opor-setting-block>Quota: 3 of 5</opor-setting-block>
      <opor-setting-bar><input opor-input aria-label="Filter" /></opor-setting-bar>
    </opor-setting-group>
    <opor-setting-row class="alone" title="Dark mode" hasCard [isChecked]="false" />
  `,
})
class Host {
  readonly on = signal(true);
}

async function setup(component: new () => unknown = Host) {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporSettingGroup', () => {
  it('with isRegion, a region named by its heading (h2 with nothing around it), with its description, actions and one card', async () => {
    const { loader, el } = await setup();
    const group = await loader.getHarness(OporSettingGroupHarness.with({ title: 'Notifications' }));
    expect(await group.getLevel()).toBe(2);
    expect(await group.getDescription()).toBe('Where alerts go');
    expect(await group.getActionsText()).toBe('Test');
    expect((await group.getRows()).length).toBe(5);
    const host = el.querySelector('opor-setting-group') as HTMLElement;
    expect(host.getAttribute('role')).toBe('region');
    expect(el.querySelector(`#${host.getAttribute('aria-labelledby')}`)?.textContent).toBe('Notifications');
    expect(host.hasAttribute('title')).toBe(false);
    expect(host.querySelector('.surface > opor-setting-block')).not.toBeNull();
  });

  it('h3 inside a dialog (the surface level), or its own level; not a region without isRegion', async () => {
    @Component({
      selector: 'opor-test-dialog',
      template: '<ng-content />',
      providers: [{ provide: OPOR_SECTION_LEVEL, useValue: { level: signal(3) } }],
    })
    class Dialog {}
    @Component({
      imports: [OporSettingGroup, Dialog],
      template: `<opor-test-dialog><opor-setting-group title="Members" /></opor-test-dialog><opor-setting-group title="Danger zone" [level]="4" />`,
    })
    class Levels {}
    const { loader, el } = await setup(Levels);
    expect(await (await loader.getHarness(OporSettingGroupHarness.with({ title: 'Members' }))).getLevel()).toBe(3);
    expect(el.querySelector('opor-setting-group')?.hasAttribute('role')).toBe(false);
    expect(await (await loader.getHarness(OporSettingGroupHarness.with({ title: 'Danger zone' }))).getLevel()).toBe(4);
  });

  it('without a title it still shows its actions, and is not a region', async () => {
    @Component({
      imports: [OporSettingGroup, OporSettingRow],
      template: `<opor-setting-group><button type="button" slot="actions">Add</button><opor-setting-row title="Email" [isChecked]="true" /></opor-setting-group>`,
    })
    class NoTitle {}
    const { el } = await setup(NoTitle);
    expect(el.querySelector('.head[data-shown] .actions button')?.textContent).toBe('Add');
    expect(el.querySelector('opor-setting-group')?.hasAttribute('role')).toBe(false);
  });
});

describe('OporSettingRow', () => {
  it('[(isChecked)] brings a Toggle named by the title and described by the description', async () => {
    const { fixture, loader, el } = await setup();
    const row = await loader.getHarness(OporSettingRowHarness.with({ title: 'Email' }));
    const toggle = await row.getToggle();
    expect(toggle).not.toBeNull();
    expect(await row.isChecked()).toBe(true);
    const sw = el.querySelector('opor-setting-row.toggle [role="switch"]') as HTMLButtonElement;
    expect(sw.labels?.[0]?.textContent).toBe('Email');
    expect(el.querySelector(`#${sw.getAttribute('aria-describedby')}`)?.textContent).toBe('A daily digest');
    expect(await row.isGroup()).toBe(false);
    await toggle?.toggle();
    await fixture.whenStable();
    expect(fixture.componentInstance instanceof Host && fixture.componentInstance.on()).toBe(false);
    // Inside a group the group draws the card; alone, hasCard frames it
    expect(el.querySelector('opor-setting-row.toggle')?.hasAttribute('data-card')).toBe(false);
    expect(el.querySelector('opor-setting-row.alone')?.hasAttribute('data-card')).toBe(true);
  });

  it('one field control is named by the title (label for) and described by the description', async () => {
    const { el } = await setup();
    const input = el.querySelector('opor-setting-row.field input') as HTMLInputElement;
    expect(input.labels?.[0]?.textContent).toBe('Webhook URL');
    expect(el.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toBe('Called on every alert');
  });

  it('a Select and a Segmented point at the title (aria-labelledby)', async () => {
    const { el } = await setup();
    const select = el.querySelector('opor-setting-row.select opor-select') as HTMLElement;
    const trigger = select.querySelector('[aria-labelledby]') ?? select;
    expect(el.querySelector(`#${trigger.getAttribute('aria-labelledby')?.split(' ')[0]}`)?.textContent).toBe('Retention');
    const segmented = el.querySelector('opor-setting-row.segmented [role="radiogroup"]') as HTMLElement;
    expect(el.querySelector(`#${segmented.getAttribute('aria-labelledby')?.split(' ')[0]}`)?.textContent).toBe('Channel');
  });

  it('a button keeps its own name; the row is a group named by the title and described once, by the group', async () => {
    const { loader, el } = await setup();
    const row = await loader.getHarness(OporSettingRowHarness.with({ title: 'API key' }));
    expect(await row.isGroup()).toBe(true);
    const btn = el.querySelector('opor-setting-row.action button') as HTMLButtonElement;
    expect(btn.hasAttribute('aria-labelledby')).toBe(false);
    expect(btn.hasAttribute('aria-describedby')).toBe(false);
    const host = el.querySelector('opor-setting-row.action') as HTMLElement;
    expect(el.querySelector(`#${host.getAttribute('aria-describedby')}`)?.textContent).toBe('Shown once');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
