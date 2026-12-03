import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporInputHarness } from '@opor/ui/input/testing';
import { OporInput, type OporInputSize } from './input';

@Component({
  imports: [OporInput, OporField, ReactiveFormsModule],
  template: `
    <opor-field label="Workflow name" hint="Visible to everyone" isRequired [error]="error()">
      <input opor-input placeholder="Nightly index review" [formControl]="name" />
    </opor-field>
    <input opor-input aria-label="SQL_ID" isMono [size]="size()" [isInvalid]="isInvalid()" value="g0dq3zh1x8k2p" />
    <textarea opor-input aria-label="Notes" rows="3" [disabled]="disabled()"></textarea>
  `,
})
class Host {
  readonly name = new FormControl('', { nonNullable: true });
  readonly error = signal<string | null>(null);
  readonly size = signal<OporInputSize>('md');
  readonly isInvalid = signal(false);
  readonly disabled = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    name: await loader.getHarness(OporInputHarness.with({ placeholder: 'Nightly index review' })),
    sql: await loader.getHarness(OporInputHarness.with({ value: 'g0dq3zh1x8k2p' })),
    field: await loader.getHarness(OporFieldHarness.with({ label: 'Workflow name' })),
  };
}

describe('OporInput', () => {
  it('renders on native elements with the defaults: md, not mono, no native size attribute', async () => {
    const { name, loader, fixture } = await setup();
    expect(await name.getSize()).toBe('md');
    expect(await name.isMono()).toBe(false);
    const [, , notes] = await loader.getAllHarnesses(OporInputHarness);
    expect(await notes.isTextarea()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('input[size]')).toBeNull();
  });

  it('follows the size and isMono', async () => {
    const { sql, host } = await setup();
    expect(await sql.isMono()).toBe(true);
    for (const size of ['xs', 'sm', 'lg'] as const) {
      host.size.set(size);
      expect(await sql.getSize()).toBe(size);
    }
  });

  it('is labelled, described and marked required by its Field, and invalid with the error', async () => {
    const { name, field, host } = await setup();
    expect(await field.getLabelFor()).toBe(await name.getId());
    expect(await name.getDescribedBy()).toEqual([await field.getHintId()]);
    expect(await name.isRequired()).toBe(true);
    expect(await field.isRequired()).toBe(true);
    expect(await name.isInvalid()).toBe(false);
    host.error.set('Give the workflow a name.');
    expect(await name.isInvalid()).toBe(true);
    expect(await name.getDescribedBy()).toEqual([await field.getErrorId(), await field.getHintId()]);
    expect(await field.getError()).toBe('Give the workflow a name.');
    expect(await field.getAnnouncement()).toBe('Give the workflow a name.');
  });

  it('isInvalid sets aria-invalid outside a Field', async () => {
    const { sql, host } = await setup();
    expect(await sql.isInvalid()).toBe(false);
    host.isInvalid.set(true);
    expect(await sql.isInvalid()).toBe(true);
  });

  it('writes the form control through the native value accessor', async () => {
    const { name, host } = await setup();
    await name.setValue('Weekly stats');
    expect(host.name.value).toBe('Weekly stats');
    host.name.setValue('Nightly');
    expect(await name.getValue()).toBe('Nightly');
  });

  it('disables natively', async () => {
    const { loader, host } = await setup();
    host.disabled.set(true);
    const [, , notes] = await loader.getAllHarnesses(OporInputHarness);
    expect(await notes.isDisabled()).toBe(true);
  });

  it('has no axe violations, valid, invalid and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.error.set('Give the workflow a name.');
    host.isInvalid.set(true);
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
