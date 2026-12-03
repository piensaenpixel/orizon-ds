import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporRadioGroupHarness } from '@opor/ui/radio-group/testing';
import { OporRadioGroup } from './radio-group';
import type { OporRadioOption } from './index';

@Component({
  imports: [OporRadioGroup, ReactiveFormsModule],
  template: `
    <opor-radio-group label="Is this expected?" [options]="answers" [(value)]="answer" [disabled]="disabled()" />
    <opor-radio-group label="Frequency" hasVisibleLabel [options]="frequencies" [formControl]="frequency" />
  `,
})
class Host {
  readonly answers = ['Yes', 'No', 'I don’t know'];
  readonly frequencies: OporRadioOption[] = [
    { value: 'hourly', label: 'Hourly', hint: 'Every hour, on the hour' },
    { value: 'daily', label: 'Daily', hint: 'At 06:00, before the working day' },
    { value: 'weekly', label: 'Weekly', disabled: true },
  ];
  answer: string | null = null;
  readonly disabled = signal(false);
  readonly frequency = new FormControl('daily', { nonNullable: true });
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    answer: await loader.getHarness(OporRadioGroupHarness.with({ label: 'Is this expected?' })),
    frequency: await loader.getHarness(OporRadioGroupHarness.with({ label: 'Frequency' })),
  };
}

describe('OporRadioGroup', () => {
  it('lists strings and option objects, with the question hidden by default and shown with hasVisibleLabel', async () => {
    const { answer, frequency } = await setup();
    expect(await Promise.all((await answer.getOptions()).map((r) => r.getText()))).toEqual(['Yes', 'No', 'I don’t know']);
    expect(await answer.hasVisibleLabel()).toBe(false);
    expect(await frequency.hasVisibleLabel()).toBe(true);
    const [hourly] = await frequency.getOptions();
    expect(await hourly.getHint()).toBe('Every hour, on the hour');
  });

  it('is a radiogroup named by its question; the radios share one name', async () => {
    const { answer, fixture } = await setup();
    const [labelId] = await answer.getLabelledBy();
    expect(document.getElementById(labelId)?.textContent).toBe('Is this expected?');
    const names = await Promise.all((await answer.getOptions()).map((r) => r.getName()));
    expect(new Set(names).size).toBe(1);
    expect((fixture.nativeElement as HTMLElement).querySelector('opor-radio-group')?.getAttribute('role')).toBe('radiogroup');
  });

  it('names each radio by its label and describes it by its hint', async () => {
    const { fixture } = await setup();
    const radio = (fixture.nativeElement as HTMLElement).querySelectorAll('opor-radio-group')[1].querySelector('input') as HTMLInputElement;
    expect(document.getElementById(String(radio.getAttribute('aria-labelledby')))?.textContent).toBe('Hourly');
    expect(document.getElementById(String(radio.getAttribute('aria-describedby')))?.textContent).toBe('Every hour, on the hour');
  });

  it('checks an option and emits its value', async () => {
    const { answer, host } = await setup();
    expect(await (await answer.getSelected())?.getText() ?? null).toBeNull();
    await answer.select({ text: 'No' });
    expect(host.answer).toBe('No');
    expect(await (await answer.getSelected())?.getText() ?? null).toBe('No');
  });

  it('drives and follows a reactive form; a disabled option cannot be checked', async () => {
    const { frequency, host } = await setup();
    expect(await (await frequency.getSelected())?.getText() ?? null).toBe('Daily');
    await frequency.select({ text: 'Hourly' });
    expect(host.frequency.value).toBe('hourly');
    const [weekly] = await frequency.getOptions({ text: 'Weekly' });
    expect(await weekly.isDisabled()).toBe(true);
    host.frequency.setValue('daily');
    expect(await (await frequency.getSelected())?.getText() ?? null).toBe('Daily');
    host.frequency.disable();
    expect(await frequency.isDisabled()).toBe(true);
  });

  it('disabled turns off every option', async () => {
    const { answer, host } = await setup();
    host.disabled.set(true);
    expect(await answer.isDisabled()).toBe(true);
    const radios = await answer.getOptions();
    expect((await Promise.all(radios.map((r) => r.isDisabled()))).every(Boolean)).toBe(true);
  });

  it('select() says which filter matched nothing, patterns included', async () => {
    const { answer } = await setup();
    await expect(answer.select({ text: /Weekly/ })).rejects.toThrow('no option matches { text: /Weekly/ }');
  });

  it('has no axe violations, enabled, checked and disabled', async () => {
    const { fixture, answer, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    await answer.select({ text: 'Yes' });
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
