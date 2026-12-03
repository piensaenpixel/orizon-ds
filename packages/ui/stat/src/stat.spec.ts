import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporStatGroupHarness, OporStatHarness } from '@opor/ui/stat/testing';
import { OporStat, OporStatGroup, type OporStatVariant } from './stat';

@Component({
  imports: [OporStat, OporStatGroup],
  template: `
    <opor-stat-group [cols]="3">
      <opor-stat [value]="value()" label="Open findings" sub="3 new today" tone="amber" toneLabel="needs attention" [variant]="variant()" />
      <opor-stat [value]="38" [total]="40" label="Tables loaded" />
      <opor-stat value="Healthy" label="Agent" tone="green" isText />
      <opor-stat value="31 ms" label="Response time" variant="card" [format]="ms"><span slot="sub">26% better than peers</span></opor-stat>
    </opor-stat-group>
  `,
})
class Host {
  readonly value = signal<string | number>(1234.5);
  readonly variant = signal<OporStatVariant>('tile');
  readonly ms = (v: number) => `${v} ms`;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporStat', () => {
  it('a number goes through the locale format; a string is shown as it is', async () => {
    const { fixture, host, loader } = await setup();
    const stat = await loader.getHarness(OporStatHarness.with({ label: 'Open findings' }));
    expect(await stat.getValue()).toBe('1,234.5');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(await stat.getValue()).toMatch(/^1\.?234,5$/);
    host.value.set('About 1k');
    await fixture.whenStable();
    expect(await stat.getValue()).toBe('About 1k');
    expect(await (await loader.getHarness(OporStatHarness.with({ label: 'Response time' }))).getValue()).toBe('31 ms');
  });

  it('the tone colours the value and toneLabel says it in words after it', async () => {
    const { loader } = await setup();
    const stat = await loader.getHarness(OporStatHarness.with({ label: 'Open findings' }));
    expect(await stat.getTone()).toBe('amber');
    expect(await stat.getToneLabel()).toBe('needs attention');
    expect(await stat.getSub()).toBe('3 new today');
    const agent = await loader.getHarness(OporStatHarness.with({ label: 'Agent' }));
    expect(await agent.isText()).toBe(true);
    expect(await agent.getToneLabel()).toBeNull();
  });

  it('total is written after the value; the sub slot takes rich content', async () => {
    const { loader } = await setup();
    const loaded = await loader.getHarness(OporStatHarness.with({ label: 'Tables loaded' }));
    expect(await loaded.getValue()).toBe('38');
    expect(await loaded.getTotal()).toBe('40');
    const card = await loader.getHarness(OporStatHarness.with({ label: 'Response time' }));
    expect(await card.getVariant()).toBe('card');
    expect(await card.getSub()).toBe('26% better than peers');
  });

  it('the card puts the label first; the tile the value first', async () => {
    const { fixture, host, el } = await setup();
    const first = () => el.querySelector('opor-stat')?.firstElementChild?.className;
    expect(first()).toContain('value');
    host.variant.set('card');
    await fixture.whenStable();
    expect(first()).toContain('label');
  });

  it('a group lays them in cols columns', async () => {
    const { loader } = await setup();
    const group = await loader.getHarness(OporStatGroupHarness);
    expect(await group.getColumns()).toBe(3);
    expect((await group.getStats()).length).toBe(4);
    expect((await group.getStats({ tone: 'green' })).length).toBe(1);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
