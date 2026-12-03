import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporPresetSelectHarness } from '@opor/ui/preset-select/testing';
import { OporPresetSelect } from './preset-select';

@Component({
  imports: [OporPresetSelect, OporField, ReactiveFormsModule],
  template: `
    <p>Unused in the last <opor-preset-select variant="inline" label="Days" [presets]="[7, 30, 1000]" [(value)]="days" [(isOpen)]="open" /> days</p>
    <opor-field label="Retention" hint="In days">
      <opor-preset-select [presets]="[7, 30]" [formControl]="retention" />
    </opor-field>
    <opor-preset-select label="Threshold" [(value)]="threshold" />
  `,
})
class Host {
  readonly days = signal<number | string>(30);
  readonly open = signal(false);
  readonly retention = new FormControl<number | string>(45);
  readonly threshold = signal<number | string>('80%');
}

@Component({
  imports: [OporPresetSelect],
  template: `<opor-preset-select label="Days" [presets]="[7, 30]" [value]="7" [isOpen]="true" />`,
})
class OpenHost {}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [inline, inField, free] = await loader.getAllHarnesses(OporPresetSelectHarness);
  return { fixture, host: fixture.componentInstance, loader, inline, inField, free };
}

describe('OporPresetSelect', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('shows the presets (formatted) and "Custom…"; a value that is not a preset shows the free field', async () => {
    const { inline, inField } = await setup();
    expect(await inline.getValueText()).toBe('30');
    expect(await inline.isCustom()).toBe(false);
    await inline.open();
    const options = await inline.getOptions();
    expect(await Promise.all(options.map((o) => o.getText()))).toEqual(['7', '30', '1,000', 'Custom…']);
    await inline.close();
    expect(await inField.getValueText()).toBe('Custom…');
    expect(await inField.isCustom()).toBe(true);
    expect(await inField.getCustomValue()).toBe('45');
  });

  it('picking a preset emits it; [(isOpen)] follows the list', async () => {
    const { inline, host } = await setup();
    await inline.open();
    expect(host.open()).toBe(true);
    await inline.select({ text: '7' });
    expect(host.days()).toBe(7);
    expect(host.open()).toBe(false);
  });

  it('a bound isOpen opens the list from the start', async () => {
    const fixture = TestBed.createComponent(OpenHost);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    const [days] = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(OporPresetSelectHarness);
    expect(await days.isOpen()).toBe(true);
    expect((await days.getOptions()).length).toBe(3);
  });

  it('"Custom…" opens the free field and focuses it; typing a number emits a number', async () => {
    const { inline, host } = await setup();
    await inline.select({ text: 'Custom…' });
    expect(await inline.isCustom()).toBe(true);
    expect(await inline.isCustomFocused()).toBe(true);
    expect(host.days()).toBe(30);
    await inline.setCustomValue('14');
    expect(host.days()).toBe(14);
    await inline.setCustomValue('30');
    expect(host.days()).toBe(30);
    expect(await inline.isCustom()).toBe(true);
  });

  it('names the free field "Custom" plus its name; inside a Field, by the label and "Custom"', async () => {
    const { inline, inField, loader } = await setup();
    await inline.select({ text: 'Custom…' });
    expect(await inline.getCustomName()).toEqual({ labelledBy: null, label: 'Custom days' });
    const field = await loader.getHarness(OporFieldHarness);
    const name = await inField.getCustomName();
    const ids = (name.labelledBy ?? '').split(' ');
    expect(ids[0]).toBe(await field.getLabelId());
    expect(document.getElementById(ids[1])?.textContent).toBe('Custom');
  });

  it('a form value that is a preset hides the free field', async () => {
    const { fixture, host, inField } = await setup();
    host.retention.setValue(7);
    await fixture.whenStable();
    expect(await inField.isCustom()).toBe(false);
    expect(await inField.getValueText()).toBe('7');
  });

  it('without presets it is only the free field', async () => {
    const { free, host } = await setup();
    expect(await free.isCustom()).toBe(true);
    expect(await free.getCustomName()).toEqual({ labelledBy: null, label: 'Threshold' });
    await free.setCustomValue('90%');
    expect(host.threshold()).toBe('90%');
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, inline } = await setup();
    await inline.select({ text: 'Custom…' });
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await inline.open();
    await expect(document.querySelector('[role="listbox"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
