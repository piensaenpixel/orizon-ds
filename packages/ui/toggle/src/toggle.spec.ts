import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporToggleHarness } from '@opor/ui/toggle/testing';
import { OporToggle } from './toggle';

@Component({
  imports: [OporToggle, OporField, ReactiveFormsModule],
  template: `
    <button opor-toggle label="Active" [disabled]="disabled()" [isDisabledInteractive]="interactive()" [(isChecked)]="active"></button>
    <opor-field label="Notify me" hint="By email" [error]="error()">
      <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the Field's label -->
      <button opor-toggle [formControl]="notify"></button>
    </opor-field>
    <div><span id="row">Auto-scale</span><button opor-toggle labelledBy="row"></button></div>
  `,
})
class Host {
  readonly active = signal(false);
  readonly disabled = signal(false);
  readonly interactive = signal(false);
  readonly error = signal<string | null>(null);
  readonly notify = new FormControl(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [active, notify, row] = await loader.getAllHarnesses(OporToggleHarness);
  return { fixture, host: fixture.componentInstance, loader, active, notify, row };
}

describe('OporToggle', () => {
  it('finds a switch by its label and flips it, writing [(isChecked)]', async () => {
    const { loader, host } = await setup();
    const active = await loader.getHarness(OporToggleHarness.with({ label: 'Active' }));
    expect(await active.isChecked()).toBe(false);
    await active.toggle();
    expect(await active.isChecked()).toBe(true);
    expect(host.active()).toBe(true);
    await active.uncheck();
    expect(host.active()).toBe(false);
    expect(await loader.getAllHarnesses(OporToggleHarness.with({ checked: true }))).toHaveLength(0);
  });

  it('is labelled by a Field, described by its hint and error, and drives a FormControl', async () => {
    const { fixture, loader, host, notify } = await setup();
    const field = await loader.getHarness(OporFieldHarness);
    expect(await field.getLabelFor()).toBe(await notify.getId());
    expect(await notify.getLabel()).toBeNull();
    expect(await notify.getDescribedBy()).toEqual([await field.getHintId()]);
    await notify.check();
    expect(host.notify.value).toBe(true);
    host.error.set('Pick a channel');
    await fixture.whenStable();
    expect(await notify.isInvalid()).toBe(true);
    host.notify.disable();
    expect(await notify.isDisabled()).toBe(true);
  });

  it('is labelled by the text of a settings row with labelledBy', async () => {
    const { fixture, row } = await setup();
    const el = fixture.nativeElement.querySelectorAll('button')[2] as HTMLElement;
    expect(el.getAttribute('aria-labelledby')).toBe('row');
    expect(await row.getLabel()).toBeNull();
  });

  it('"Coming soon": disabled isDisabledInteractive stays focusable and ignores clicks', async () => {
    const { host, active } = await setup();
    host.disabled.set(true);
    expect(await active.isDisabled()).toBe(true);
    expect(await active.isFocusable()).toBe(false);
    host.interactive.set(true);
    expect(await active.isFocusable()).toBe(true);
    await active.focus();
    expect(await active.isFocused()).toBe(true);
    await active.toggle();
    expect(await active.isChecked()).toBe(false);
  });

  it('has no axe violations, off, on, invalid and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.active.set(true);
    host.error.set('Pick a channel');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
