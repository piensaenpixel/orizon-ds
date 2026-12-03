import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporCheckIconHarness } from '@opor/ui/check-icon/testing';
import { OporCheckIcon, type OporCheckState } from './check-icon';

@Component({
  imports: [OporCheckIcon],
  template: `
    <opor-check-icon class="ok" state="ok" label="Passed" />
    <opor-check-icon class="run" [state]="state()" />
    <opor-check-icon class="pending" />
  `,
})
class Host {
  readonly state = signal<OporCheckState>('run');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporCheckIcon', () => {
  it('a labelled result is an image named by its label', async () => {
    const { loader, el } = await setup();
    const ok = await loader.getHarness(OporCheckIconHarness.with({ label: 'Passed' }));
    expect(await ok.getState()).toBe('ok');
    expect(await ok.isDecorative()).toBe(false);
    const host = el.querySelector('opor-check-icon.ok') as HTMLElement;
    expect(host.getAttribute('role')).toBe('img');
    expect(host.querySelector('svg')).not.toBeNull();
  });

  it('without a label it is hidden; the shape follows the state', async () => {
    const { loader, el, fixture, host } = await setup();
    const run = await loader.getHarness(OporCheckIconHarness.with({ state: 'run' }));
    expect(await run.isDecorative()).toBe(true);
    expect(await run.getLabel()).toBeNull();
    expect(el.querySelector('opor-check-icon.run svg.spinner')).not.toBeNull();
    host.state.set('fail');
    await fixture.whenStable();
    expect(await run.getState()).toBe('fail');
    expect(el.querySelector('opor-check-icon.run svg.spinner')).toBeNull();
    expect(el.querySelector('opor-check-icon.pending .ring')).not.toBeNull();
  });

  it('an unknown state draws as pending', async () => {
    const { el, fixture, host } = await setup();
    host.state.set('later' as OporCheckState);
    await fixture.whenStable();
    expect(el.querySelector('opor-check-icon.run')?.getAttribute('data-state')).toBe('pending');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
