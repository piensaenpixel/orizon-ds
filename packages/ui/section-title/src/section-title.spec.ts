import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporSectionTitleHarness } from '@opor/ui/section-title/testing';
import { OPOR_SECTION_LEVEL, OporSectionLevelPrimitive } from '@opor/primitives/core';
import { OporCard } from '@opor/ui/card';
import { OporSectionTitle } from './section-title';

@Component({
  selector: 'opor-test-panel',
  template: `<h2>Details</h2><ng-content />`,
  providers: [{ provide: OPOR_SECTION_LEVEL, useValue: { level: signal(3) } }],
})
class Panel {}

@Component({
  imports: [OporSectionTitle, OporSectionLevelPrimitive, Panel, OporCard],
  template: `
    <opor-section-title>Sources <button type="button" slot="actions">Add</button></opor-section-title>
    <div [oporSectionLevel]="4"><opor-section-title>Inside a block</opor-section-title></div>
    <opor-section-title [level]="level()">Own level</opor-section-title>
    <opor-test-panel><opor-section-title>In a panel</opor-section-title></opor-test-panel>
    <opor-card title="Sessions" [level]="2"><opor-section-title>In a card</opor-section-title></opor-card>
    <opor-card><opor-section-title>In a card without a title</opor-section-title></opor-card>
  `,
})
class Host {
  readonly level = signal(2);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporSectionTitle', () => {
  it('is an h2 by default, with the action beside the heading and not in it', async () => {
    const { loader, el } = await setup();
    const title = await loader.getHarness(OporSectionTitleHarness.with({ text: 'Sources' }));
    expect(await title.getLevel()).toBe(2);
    expect(el.querySelector('[role=heading] button')).toBeNull();
    expect(el.querySelector('opor-section-title button[slot=actions]')).not.toBeNull();
  });

  it('follows the block around it, its own level and the surface it sits on', async () => {
    const { fixture, loader } = await setup();
    expect(await (await loader.getHarness(OporSectionTitleHarness.with({ text: 'Inside a block' }))).getLevel()).toBe(4);
    expect(await (await loader.getHarness(OporSectionTitleHarness.with({ text: 'In a panel' }))).getLevel()).toBe(3);
    // One below the title of a Card; without a title, the level around it
    expect(await (await loader.getHarness(OporSectionTitleHarness.with({ text: 'In a card' }))).getLevel()).toBe(3);
    expect(await (await loader.getHarness(OporSectionTitleHarness.with({ text: 'In a card without a title' }))).getLevel()).toBe(2);
    const own = await loader.getHarness(OporSectionTitleHarness.with({ text: 'Own level' }));
    expect(await own.getLevel()).toBe(2);
    fixture.componentInstance.level.set(6);
    await fixture.whenStable();
    expect(await own.getLevel()).toBe(6);
  });

  it('has no axe violations in an outline that fits', async () => {
    @Component({
      imports: [OporSectionTitle, OporSectionLevelPrimitive],
      template: `<h1>Page</h1><h2>Database</h2><div [oporSectionLevel]="3"><opor-section-title>Sources <button type="button" slot="actions">Add</button></opor-section-title></div>`,
    })
    class Outline {}
    const fixture = TestBed.createComponent(Outline);
    await fixture.whenStable();
    await expect(fixture.nativeElement).toHaveNoAxeViolations();
  });
});
