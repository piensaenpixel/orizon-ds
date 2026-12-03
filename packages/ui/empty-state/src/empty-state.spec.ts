import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporEmptyStateHarness } from '@opor/ui/empty-state/testing';
import { OporEmptyState } from './empty-state';

@Component({
  imports: [OporEmptyState],
  template: `
    <opor-empty-state title="No findings yet" [level]="level()">
      <svg slot="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>
      They appear after the first run of a workflow.
      <button type="button" slot="actions">New workflow</button>
    </opor-empty-state>
    <opor-empty-state title="No workflows yet" size="sm" isFramed />
    <opor-empty-state title="No matches" isLive [isShown]="noMatch()">Nothing called “{{ query() }}”.</opor-empty-state>
  `,
})
class Host {
  readonly level = signal<number | undefined>(undefined);
  readonly noMatch = signal(false);
  readonly query = signal('');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporEmptyState', () => {
  it('a title, the explanation, the action and a decorative icon; the host has no tooltip', async () => {
    const { loader, el } = await setup();
    const empty = await loader.getHarness(OporEmptyStateHarness.with({ title: 'No findings yet' }));
    expect(await empty.getText()).toBe('They appear after the first run of a workflow.');
    expect(await empty.getLevel()).toBeNull();
    expect(await empty.getSize()).toBe('md');
    expect(el.querySelector('opor-empty-state')?.hasAttribute('title')).toBe(false);
    expect(el.querySelector('[slot=icon]')?.closest('[aria-hidden="true"]')).toBeTruthy();
    expect(el.querySelector('.actions [slot=actions]')).not.toBeNull();
  });

  it('level makes the title a heading, clamped to 2..6', async () => {
    const { fixture, host, loader } = await setup();
    const empty = await loader.getHarness(OporEmptyStateHarness.with({ title: 'No findings yet' }));
    host.level.set(3);
    await fixture.whenStable();
    expect(await empty.getLevel()).toBe(3);
    host.level.set(8);
    await fixture.whenStable();
    expect(await empty.getLevel()).toBe(6);
  });

  it('small and framed', async () => {
    const { loader } = await setup();
    const empty = await loader.getHarness(OporEmptyStateHarness.with({ title: 'No workflows yet' }));
    expect(await empty.getSize()).toBe('sm');
    expect(await empty.isFramed()).toBe(true);
  });

  it('isLive announces the title when it shows, once, not the query', async () => {
    const { fixture, host, loader } = await setup();
    const announcer = TestBed.inject(OporAnnouncer);
    const spy = jest.spyOn(announcer, 'announce');
    const empty = await loader.getHarness(OporEmptyStateHarness.with({ title: 'No matches' }));
    expect(await empty.isShown()).toBe(false);
    host.query.set('xyz');
    host.noMatch.set(true);
    await fixture.whenStable();
    expect(await empty.isShown()).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe('No matches');
    host.query.set('xyzz');
    await fixture.whenStable();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
