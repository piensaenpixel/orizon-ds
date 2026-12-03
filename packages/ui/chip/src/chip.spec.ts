import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestKey } from '@angular/cdk/testing';
import { OporChipGroupHarness, OporChipHarness, OporChipTagHarness } from '@opor/ui/chip/testing';
import { OporChip, OporChipCheck, OporChipGroup, OporChipTag } from './chip';

@Component({
  imports: [OporChip, OporChipCheck, OporChipGroup, OporChipTag],
  template: `
    <opor-chip-group label="Reason" isLabelVisible>
      @for (o of options; track o[0]) {
        <button opor-chip [selected]="reason() === o[0]" [count]="o[1]" (click)="reason.set(o[0])">{{ o[0] }}</button>
      }
    </opor-chip-group>
    <button opor-chip variant="action" isFloating><svg slot="icon-start" viewBox="0 0 24 24"><path d="M12 5v14" /></svg>Add Jira output</button>
    <opor-chip-group label="Databases">
      <button opor-chip-check [(isChecked)]="prod">PROD-01</button>
      <button opor-chip-check disabled>DWH</button>
    </opor-chip-group>
    <input class="field" aria-label="Add a recipient" #field />
    <div class="tags">
      @for (m of to(); track m) {
        <opor-chip-tag [removeFocus]="field" (remove)="drop(m)">{{ m }}</opor-chip-tag>
      }
    </div>
  `,
})
class Host {
  readonly options: [string, number][] = [
    ['All', 14],
    ['Top consumer', 4],
    ['Behavior change', 6],
  ];
  readonly reason = signal('All');
  prod = false;
  readonly to = signal(['dba@example.com', 'oncall@example.com']);
  drop(m: string) {
    this.to.update((list) => list.filter((x) => x !== m));
  }
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporChip, OporChipCheck, OporChipTag and OporChipGroup', () => {
  afterEach(() => document.body.querySelectorAll('[ng-version]').forEach((n) => n.remove()));

  it('filter chips in a group named by its visible label: toggle buttons with a count, one Tab stop', async () => {
    const { host, loader } = await setup();
    const group = await loader.getHarness(OporChipGroupHarness.with({ label: 'Reason' }));
    expect(await group.isLabelVisible()).toBe(true);
    const items = await group.getItems();
    expect(await Promise.all(items.map((c) => c.getText()))).toEqual(['All', 'Top consumer', 'Behavior change']);
    expect(await items[0].getCount()).toBe('14');
    expect(await (await group.getSelected())?.getText()).toBe('All');
    expect(await Promise.all(items.map((c) => c.isTabStop()))).toEqual([true, false, false]);
    await group.select({ text: 'Top consumer' });
    expect(host.reason()).toBe('Top consumer');
    await items[1].press(TestKey.RIGHT_ARROW);
    expect(await items[2].isFocused()).toBe(true);
    expect(host.reason()).toBe('Top consumer');
    await expect(group.select({ text: 'Nope' })).rejects.toThrow('no chip matches');
  });

  it('an action chip has no pressed state; its icon is decoration', async () => {
    const { loader, el } = await setup();
    const action = await loader.getHarness(OporChipHarness.with({ text: 'Add Jira output' }));
    expect(await action.getVariant()).toBe('action');
    expect(await action.isSelected()).toBe(false);
    expect(el.querySelector('[opor-chip][data-variant=action]')?.hasAttribute('aria-pressed')).toBe(false);
    expect(el.querySelector('[slot=icon-start]')?.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('check chips tick with [(isChecked)]; a disabled one does not', async () => {
    const { host, loader } = await setup();
    const group = await loader.getHarness(OporChipGroupHarness.with({ label: 'Databases' }));
    const [prod, dwh] = await group.getChecks();
    await prod.check();
    expect(host.prod).toBe(true);
    expect(await group.getChecks({ checked: true })).toHaveLength(1);
    expect(await dwh.isDisabled()).toBe(true);
    await dwh.toggle();
    expect(await dwh.isChecked()).toBe(false);
  });

  it('tag chips name their remove button after their text and move focus after removing', async () => {
    const { loader, el } = await setup();
    const tags = await loader.getAllHarnesses(OporChipTagHarness);
    expect(await tags[0].getRemoveLabel()).toBe('Remove dba@example.com');
    await tags[0].remove();
    expect((await loader.getAllHarnesses(OporChipTagHarness)).length).toBe(1);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove oncall@example.com');
    const [last] = await loader.getAllHarnesses(OporChipTagHarness);
    await last.remove();
    expect(document.activeElement).toBe(el.querySelector('.field'));
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
