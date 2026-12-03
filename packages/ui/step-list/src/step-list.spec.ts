import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporStepListHarness } from '@opor/ui/step-list/testing';
import { OporStepList, OporStepListItem, type OporStepListVariant, type OporStepStatus } from './index';

@Component({
  imports: [OporStepList, OporStepListItem],
  template: `
    <opor-step-list label="Connection checks" [variant]="variant()" [isNumbered]="numbered()" isLive>
      <opor-step-list-item status="done">Network<span slot="detail">Reached db01:1521</span><span slot="meta">38 ms</span></opor-step-list-item>
      <opor-step-list-item [status]="credentials()">Credentials</opor-step-list-item>
      <opor-step-list-item status="pending" statusLabel="waiting for credentials">Views</opor-step-list-item>
      <opor-step-list-item status="locked">Load</opor-step-list-item>
    </opor-step-list>
  `,
})
class Host {
  readonly variant = signal<OporStepListVariant>('compact');
  readonly numbered = signal(false);
  readonly credentials = signal<OporStepStatus>('running');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, list: await loader.getHarness(OporStepListHarness.with({ label: 'Connection checks' })) };
}

describe('OporStepList and OporStepListItem', () => {
  it('reads each step: title, status, detail and meta', async () => {
    const { list } = await setup();
    const [network, credentials, views, load] = await list.getSteps();
    expect(await network.getText()).toBe('Network');
    expect(await network.getStatus()).toBe('done');
    expect(await network.getDetail()).toBe('Reached db01:1521');
    expect(await network.getMeta()).toBe('38 ms');
    expect(await credentials.getStatus()).toBe('running');
    expect(await views.getDetail()).toBe('');
    expect(await load.getStatus()).toBe('locked');
  });

  it('says each status in words, not only with colour or icon', async () => {
    const { list } = await setup();
    const steps = await list.getSteps();
    expect(await Promise.all(steps.map((s) => s.getAccessibleText()))).toEqual([
      'Network, done',
      'Credentials, in progress',
      'Views, waiting for credentials',
      'Load, locked',
    ]);
  });

  it('marks the running step as current', async () => {
    const { list } = await setup();
    expect(await (await list.getCurrent())?.getText()).toBe('Credentials');
    expect((await list.getSteps({ status: 'done' })).length).toBe(1);
  });

  it('announces a step that changes status, with its title', async () => {
    const { fixture, host } = await setup();
    host.credentials.set('error');
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 150));
    expect(TestBed.inject(OporAnnouncer).text).toBe('Credentials: failed');
  });

  it('variant and numbered reach the steps', async () => {
    const { fixture, host, list } = await setup();
    expect(await list.getVariant()).toBe('compact');
    host.variant.set('divided');
    host.numbered.set(true);
    await fixture.whenStable();
    expect(await list.getVariant()).toBe('divided');
    const el = fixture.nativeElement as HTMLElement;
    const views = el.querySelectorAll('opor-step-list-item')[2];
    expect(views.getAttribute('data-variant')).toBe('divided');
    expect(views.querySelector('.number')?.textContent?.trim()).toBe('3');
    expect(views.querySelector('.icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { list } = await setup();
    const [network] = await list.getSteps();
    expect(await network.getStatusText()).toBe('completado');
  });

  it('has no axe violations, compact and divided', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.variant.set('divided');
    host.numbered.set(true);
    host.credentials.set('warning');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
