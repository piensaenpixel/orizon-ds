import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporHealthLightHarness } from '@opor/ui/health-light/testing';
import { OporHealthLight, type OporHealthState } from './index';

@Component({
  imports: [OporHealthLight],
  template: `
    <opor-health-light class="image" [state]="state()" />
    <opor-health-light state="warning" hasVisibleLabel size="sm" />
    <h2>Critical <opor-health-light state="critical" isDecorative /></h2>
    <opor-health-light state="ok" label="All 12 databases healthy" />
  `,
})
class Host {
  readonly state = signal<OporHealthState>('unknown');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [image, labelled, decorative, custom] = await loader.getAllHarnesses(OporHealthLightHarness);
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, loader, image, labelled, decorative, custom };
}

describe('OporHealthLight', () => {
  it('unknown by default: no lamp lit, an image named "No data yet"', async () => {
    const { image } = await setup();
    expect(await image.getState()).toBe('unknown');
    expect(await image.getLitLamp()).toBeNull();
    expect(await image.isImage()).toBe(true);
    expect(await image.getLabel()).toBe('No data yet');
    expect(await image.getSize()).toBe('md');
  });

  it('lights the lamp of its state and renames itself', async () => {
    const { fixture, host, image } = await setup();
    for (const [state, name] of [
      ['ok', 'Healthy'],
      ['warning', 'At risk'],
      ['critical', 'Critical'],
    ] as const) {
      host.state.set(state);
      await fixture.whenStable();
      expect(await image.getLitLamp()).toBe(state);
      expect(await image.getLabel()).toBe(name);
    }
  });

  it('hasVisibleLabel writes the verdict next to it; isDecorative hides it; label changes the words', async () => {
    const { labelled, decorative, custom, loader } = await setup();
    expect(await labelled.hasVisibleLabel()).toBe(true);
    expect(await labelled.isImage()).toBe(false);
    expect(await labelled.getLabel()).toBe('At risk');
    expect(await labelled.getSize()).toBe('sm');
    expect(await decorative.isDecorative()).toBe(true);
    expect(await decorative.getLabel()).toBeNull();
    expect(await custom.getLabel()).toBe('All 12 databases healthy');
    expect(await (await loader.getHarness(OporHealthLightHarness.with({ label: /12 databases/ }))).getState()).toBe('ok');
  });

  it('speaks Spanish through OporI18n', async () => {
    const { fixture, labelled } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(await labelled.getLabel()).toBe('En riesgo');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
