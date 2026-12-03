import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporCheckboxHarness } from '@opor/ui/checkbox/testing';
import { OporCheckbox } from './checkbox';

@Component({
  imports: [OporCheckbox, OporField, ReactiveFormsModule],
  template: `
    <button opor-checkbox [disabled]="disabled()" [isDisabledInteractive]="interactive()" [(isChecked)]="dwh">Include DWH</button>
    <button opor-checkbox label="Select PROD_ACME_01"></button>
    <opor-field label="Sources" hint="Pick at least one">
      <button opor-checkbox [formControl]="awr">AWR</button>
    </opor-field>
    <opor-field label="Terms" [error]="error()">
      <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the Field's label -->
      <button opor-checkbox [formControl]="terms"></button>
    </opor-field>
  `,
})
class Host {
  readonly dwh = signal(false);
  readonly disabled = signal(false);
  readonly interactive = signal(false);
  readonly error = signal<string | null>(null);
  readonly awr = new FormControl(true);
  readonly terms = new FormControl(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader };
}

describe('OporCheckbox', () => {
  it('finds a checkbox by its text or its label, and ticks it', async () => {
    const { loader, host } = await setup();
    const dwh = await loader.getHarness(OporCheckboxHarness.with({ text: 'Include DWH' }));
    const row = await loader.getHarness(OporCheckboxHarness.with({ label: 'Select PROD_ACME_01' }));
    expect(await dwh.getLabel()).toBeNull();
    expect(await row.getText()).toBe('');
    await dwh.check();
    expect(host.dwh()).toBe(true);
    expect(await dwh.isChecked()).toBe(true);
    await dwh.uncheck();
    expect(host.dwh()).toBe(false);
  });

  it('with text inside a Field: the Field becomes a group, the checkbox keeps its own name', async () => {
    const { loader, host } = await setup();
    const [sources] = await loader.getAllHarnesses(OporFieldHarness);
    expect(await sources.isGroup()).toBe(true);
    const awr = await loader.getHarness(OporCheckboxHarness.with({ text: 'AWR' }));
    expect(await awr.isChecked()).toBe(true);
    await awr.toggle();
    expect(host.awr.value).toBe(false);
  });

  it('without text inside a Field: the label points at it and the error marks it invalid', async () => {
    const { fixture, loader, host } = await setup();
    const [, terms] = await loader.getAllHarnesses(OporFieldHarness);
    const box = (await loader.getAllHarnesses(OporCheckboxHarness))[3];
    expect(await terms.isGroup()).toBe(false);
    expect(await terms.getLabelFor()).toBe(await box.getId());
    host.error.set('Accept the terms');
    await fixture.whenStable();
    expect(await box.isInvalid()).toBe(true);
    expect(await box.getDescribedBy()).toEqual([await terms.getErrorId()]);
  });

  it('"Coming soon": disabled isDisabledInteractive stays focusable and ignores clicks', async () => {
    const { loader, host } = await setup();
    const dwh = await loader.getHarness(OporCheckboxHarness.with({ text: 'Include DWH' }));
    host.disabled.set(true);
    expect(await dwh.isFocusable()).toBe(false);
    host.interactive.set(true);
    expect(await dwh.isDisabled()).toBe(true);
    expect(await dwh.isFocusable()).toBe(true);
    await dwh.toggle();
    expect(await dwh.isChecked()).toBe(false);
  });

  it('isIndeterminate is mixed with a dash; pressing it ticks it and emits', async () => {
    @Component({
      imports: [OporCheckbox],
      template: `<button opor-checkbox isIndeterminate (isCheckedChange)="changes.push($event)">Select all</button>`,
    })
    class All {
      readonly changes: boolean[] = [];
    }
    const fixture = TestBed.createComponent(All);
    await fixture.whenStable();
    const all = await TestbedHarnessEnvironment.loader(fixture).getHarness(OporCheckboxHarness);
    expect(await all.isIndeterminate()).toBe(true);
    expect(await all.isChecked()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).querySelector('.dash')).not.toBeNull();
    await all.toggle();
    expect(await all.isIndeterminate()).toBe(false);
    expect(await all.isChecked()).toBe(true);
    expect(fixture.componentInstance.changes).toEqual([true]);
  });

  it('has no axe violations, unticked, ticked, invalid and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.dwh.set(true);
    host.error.set('Accept the terms');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
