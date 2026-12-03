import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporInput } from '@opor/ui/input';
import { OporInputHarness } from '@opor/ui/input/testing';
import { OporRadioGroup } from '@opor/ui/radio-group';
import { OporRadioGroupHarness } from '@opor/ui/radio-group/testing';
import { OporField } from './field';

@Component({
  imports: [OporField, OporInput, OporRadioGroup],
  template: `
    <opor-field label="Port" hint="The listener port of the database." isRequired [error]="error()">
      <span slot="label-end">Default 1521</span>
      <input opor-input isMono value="1521" />
    </opor-field>
    <opor-field label="What it reads" hint="Pick one" [error]="error()">
      <opor-radio-group [options]="['Table', 'Column']" value="Table" />
    </opor-field>
    <opor-field label="Databases" hint="Pick the ones to analyze">
      <label><input type="checkbox" />PROD_ACME_01</label>
    </opor-field>
  `,
})
class Host {
  readonly error = signal<string | null>(null);
}

async function setup(initialError: string | null = null) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.error.set(initialError);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const port = await loader.getHarness(OporFieldHarness.with({ label: 'Port' }));
  const reads = await loader.getHarness(OporFieldHarness.with({ label: 'What it reads' }));
  const dbs = await loader.getHarness(OporFieldHarness.with({ label: 'Databases' }));
  return { fixture, host: fixture.componentInstance, loader, port, reads, dbs };
}

describe('OporField', () => {
  it('labels an input with <label for>, shows the asterisk and the label-end slot', async () => {
    const { port, fixture, loader } = await setup();
    const input = await loader.getHarness(OporInputHarness);
    expect(await port.getLabelFor()).toBe(await input.getId());
    expect(await port.isRequired()).toBe(true);
    expect(await input.isRequired()).toBe(true);
    expect(await port.getHint()).toBe('The listener port of the database.');
    expect(await port.isGroup()).toBe(false);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('opor-field .label-end')?.textContent).toBe('Default 1521');
    expect(el.querySelector('opor-field .required')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('names a RadioGroup with aria-labelledby (plain text label, no <label for>) and describes it', async () => {
    const { reads, loader, host } = await setup();
    const group = await loader.getHarness(OporRadioGroupHarness);
    expect(await reads.getLabelFor()).toBeNull();
    expect(await group.getLabelledBy()).toEqual([await reads.getLabelId()]);
    expect(await group.getDescribedBy()).toEqual([await reads.getHintId()]);
    host.error.set('Pick what it reads.');
    expect(await group.isInvalid()).toBe(true);
    expect((await group.getDescribedBy())[0]).toBe(await reads.getErrorId());
  });

  it('becomes a group named by its label when nothing inside can be labelled', async () => {
    const { dbs } = await setup();
    expect(await dbs.isGroup()).toBe(true);
    expect(await dbs.getLabelFor()).toBeNull();
  });

  it('announces an error that appears after the first render, not one there from the start', async () => {
    const { port, host } = await setup();
    expect(await port.getAnnouncement()).toBe('');
    host.error.set('Enter a port between 1 and 65535.');
    expect(await port.getError()).toBe('Enter a port between 1 and 65535.');
    expect(await port.getAnnouncement()).toBe('Enter a port between 1 and 65535.');
    TestBed.resetTestingModule();
    const again = await setup('Enter a port between 1 and 65535.');
    expect(await again.port.getError()).toBe('Enter a port between 1 and 65535.');
    expect(await again.port.getAnnouncement()).toBe('');
  });

  it('has no axe violations, with and without errors', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.error.set('Enter a port between 1 and 65535.');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
