import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporSectionLevelPrimitive } from '@opor/primitives/core';
import { OporCollapsibleSectionHarness } from '@opor/ui/collapsible-section/testing';
import { OporCollapsibleSection } from './collapsible-section';

@Component({
  imports: [OporCollapsibleSection, OporSectionLevelPrimitive],
  template: `
    <h1>Workflow</h1>
    <h2>Library</h2>
    <div [oporSectionLevel]="3">
      <opor-collapsible-section title="Detections" extra="19" [(isExpanded)]="open">
        <p>Unused indexes</p>
      </opor-collapsible-section>
      <opor-collapsible-section title="Sources" [isExpanded]="false" [isForcedOpen]="forced()">
        <span class="badge" slot="extra">3 new</span>
        <p>ora_sqlstats</p>
      </opor-collapsible-section>
    </div>
  `,
})
class Host {
  open = true;
  readonly forced = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporCollapsibleSection', () => {
  it('a heading of the surface’s level with the title, the extra and the content, open by default', async () => {
    const { loader, el } = await setup();
    const section = await loader.getHarness(OporCollapsibleSectionHarness.with({ title: 'Detections' }));
    expect(await section.getLevel()).toBe(3);
    expect(await section.getExtra()).toBe('19');
    expect(await section.isExpanded()).toBe(true);
    expect(await section.getText()).toBe('Unused indexes');
    expect(el.querySelector('opor-collapsible-section')?.hasAttribute('title')).toBe(false);
    expect(el.querySelector('.chevron')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('a click folds it and writes [(isExpanded)]; the content stays in the page, hidden', async () => {
    const { host, loader, el } = await setup();
    const section = await loader.getHarness(OporCollapsibleSectionHarness.with({ title: 'Detections' }));
    await section.collapse();
    expect(await section.isExpanded()).toBe(false);
    expect(host.open).toBe(false);
    expect((el.querySelector('.content') as HTMLElement).hidden).toBe(true);
    expect(el.querySelector('.content p')).not.toBeNull();
    await section.expand();
    expect(host.open).toBe(true);
  });

  it('the extra slot goes on the end side; forced open it stays open and says so', async () => {
    const { fixture, host, loader } = await setup();
    const section = await loader.getHarness(OporCollapsibleSectionHarness.with({ title: 'Sources' }));
    expect(await section.getExtra()).toBe('3 new');
    expect(await section.isExpanded()).toBe(false);
    host.forced.set(true);
    await fixture.whenStable();
    expect(await section.isExpanded()).toBe(true);
    expect(await section.isForcedOpen()).toBe(true);
    await section.toggle();
    expect(await section.isExpanded()).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
