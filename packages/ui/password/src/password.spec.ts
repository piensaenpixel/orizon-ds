import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporI18n } from '@opor/primitives/i18n';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporPasswordHarness } from '@opor/ui/password/testing';
import { OporPassword, type OporPasswordSize } from './password';

@Component({
  imports: [OporPassword, OporField, ReactiveFormsModule],
  template: `
    <opor-password label="Password" [size]="size()" [disabled]="disabled()" [(value)]="secret" />
    <opor-field label="New password" hint="At least 12 characters" [error]="error()" isRequired>
      <opor-password autocomplete="new-password" [formControl]="control" />
    </opor-field>
  `,
})
class Host {
  readonly secret = signal('');
  readonly size = signal<OporPasswordSize>('md');
  readonly disabled = signal(false);
  readonly error = signal<string | null>(null);
  readonly control = new FormControl('');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    plain: await loader.getHarness(OporPasswordHarness.with({ label: 'Password' })),
  };
}

describe('OporPassword', () => {
  it('types into [(value)] and shows the text with the toggle, which keeps its name', async () => {
    const { host, plain } = await setup();
    await plain.setValue('hunter2');
    expect(host.secret()).toBe('hunter2');
    expect(await plain.isShown()).toBe(false);
    expect(await plain.getToggleLabel()).toBe('Show password');
    await plain.toggleShown();
    expect(await plain.isShown()).toBe(true);
    expect(await plain.getToggleLabel()).toBe('Show password');
    expect(await plain.getAutocomplete()).toBe('current-password');
  });

  it('inside a Field: labelled, described, required and invalid; drives a FormControl', async () => {
    const { fixture, loader, host } = await setup();
    const field = await loader.getHarness(OporFieldHarness);
    const [, created] = await loader.getAllHarnesses(OporPasswordHarness);
    expect(await field.getLabelFor()).toBe(await created.getId());
    expect(await created.getLabel()).toBeNull();
    expect(await created.getDescribedBy()).toEqual([await field.getHintId()]);
    expect(await created.isRequired()).toBe(true);
    expect(await created.getAutocomplete()).toBe('new-password');
    await created.setValue('correct horse');
    expect(host.control.value).toBe('correct horse');
    await created.blur();
    expect(host.control.touched).toBe(true);
    host.error.set('Too short');
    await fixture.whenStable();
    expect(await created.isInvalid()).toBe(true);
    host.control.disable();
    expect(await created.isDisabled()).toBe(true);
  });

  it('takes the field sizes; disabled turns it off', async () => {
    const { host, plain } = await setup();
    expect(await plain.getSize()).toBe('md');
    host.size.set('lg');
    expect(await plain.getSize()).toBe('lg');
    host.disabled.set(true);
    expect(await plain.isDisabled()).toBe(true);
  });

  it('speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { plain } = await setup();
    expect(await plain.getToggleLabel()).toBe('Mostrar contraseña');
  });

  it('has no axe violations, hidden, shown, invalid and disabled', async () => {
    const { fixture, host, plain } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    await plain.toggleShown();
    host.error.set('Too short');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
