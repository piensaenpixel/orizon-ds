import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporCardHarness } from '@opor/ui/card/testing';
import { OporCard, type OporCardLevel } from './card';

@Component({
  imports: [OporCard],
  template: `
    <opor-card title="Installation health" meta="2 to review" [level]="level()" isPadded>
      <svg slot="icon-start" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>
      <p>One row per check.</p>
      @if (action()) {
        <button slot="actions" type="button">Test connection</button>
      }
      <span slot="footer">2 workflows</span>
    </opor-card>
    <opor-card><p>A plain surface.</p></opor-card>
    <opor-card><button slot="actions" type="button">Load</button><p>Actions only.</p></opor-card>
    <opor-card title="Sources" titleId="sources-title"><ul aria-labelledby="sources-title"><li>ora_sqlstats</li></ul></opor-card>
  `,
})
class Host {
  readonly level = signal<OporCardLevel>(3);
  readonly action = signal(true);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporCard', () => {
  it('a title gives it a header: an h3 heading with meta; the icon is decoration and not part of the title', async () => {
    const { loader, el } = await setup();
    const card = await loader.getHarness(OporCardHarness.with({ title: 'Installation health' }));
    expect(await card.hasHeader()).toBe(true);
    expect(await card.getLevel()).toBe(3);
    expect(await card.getMeta()).toBe('2 to review');
    expect(await card.getText()).toBe('One row per check.');
    expect(await card.getFooterText()).toBe('2 workflows');
    expect(await card.isPadded()).toBe(true);
    expect(el.querySelector('opor-card')?.hasAttribute('title')).toBe(false);
    expect(el.querySelector('[slot=icon-start]')?.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('level fits the heading to the page outline, clamped to 2..6', async () => {
    const { fixture, host, loader } = await setup();
    const card = await loader.getHarness(OporCardHarness.with({ title: 'Installation health' }));
    host.level.set(2);
    await fixture.whenStable();
    expect(await card.getLevel()).toBe(2);
    host.level.set(9 as OporCardLevel);
    await fixture.whenStable();
    expect(await card.getLevel()).toBe(6);
  });

  it('with no title and no actions there is no header; actions alone draw one', async () => {
    const { loader } = await setup();
    const [, plain, actions] = await loader.getAllHarnesses(OporCardHarness);
    expect(await plain.hasHeader()).toBe(false);
    expect(await plain.getTitle()).toBeNull();
    expect(await plain.getLevel()).toBeNull();
    expect(await plain.getFooterText()).toBe('');
    expect(await actions.hasHeader()).toBe(true);
  });

  it('titleId names the heading so content inside can point at it; otherwise the id is generated', async () => {
    const { loader } = await setup();
    expect(await (await loader.getHarness(OporCardHarness.with({ title: 'Sources' }))).getTitleId()).toBe('sources-title');
    expect(await (await loader.getHarness(OporCardHarness.with({ title: 'Installation health' }))).getTitleId()).toMatch(/^opor-card-title/);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
