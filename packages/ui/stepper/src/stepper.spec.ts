import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporStepperHarness } from '@opor/ui/stepper/testing';
import { OporStepper, type OporStepperOrientation } from './stepper';

@Component({
  imports: [OporStepper],
  template: `
    <opor-stepper class="h" [steps]="steps" [current]="current()" [label]="label()" (stepChange)="picked.set($event); current.set($event)" />
    <opor-stepper class="v" [orientation]="orientation()" [heading]="heading()" [steps]="steps" [current]="0" [reached]="2" />
  `,
})
class Host {
  readonly steps = ['Connect', 'Choose sources', 'Load', 'Review'];
  readonly current = signal(1);
  readonly label = signal<string | undefined>(undefined);
  readonly orientation = signal<OporStepperOrientation>('vertical');
  readonly heading = signal<string | undefined>('Set up Oracle');
  readonly picked = signal<number | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    horizontal: await loader.getHarness(OporStepperHarness.with({ selector: '.h' })),
    vertical: await loader.getHarness(OporStepperHarness.with({ label: 'Set up Oracle' })),
  };
}

/** The index of the current step, through the step harnesses. */
async function currentIndex(stepper: OporStepperHarness): Promise<number> {
  const steps = await Promise.all((await stepper.getSteps()).map((step) => step.isCurrent()));
  return steps.indexOf(true);
}

describe('OporStepper', () => {
  it('lists the steps; horizontal by default, named "Steps"', async () => {
    const { horizontal } = await setup();
    expect(await horizontal.getOrientation()).toBe('horizontal');
    expect(await horizontal.getLabel()).toBe('Steps');
    expect(await Promise.all((await horizontal.getSteps()).map((s) => s.getText()))).toEqual(['Connect', 'Choose sources', 'Load', 'Review']);
  });

  it('marks the current step and the done ones, which say so to screen readers', async () => {
    const { horizontal } = await setup();
    expect(await currentIndex(horizontal)).toBe(1);
    expect(await (await horizontal.getSteps())[0].isDone()).toBe(true);
    expect(await (await horizontal.getSteps())[2].isDone()).toBe(false);
    expect(await (await horizontal.getSteps())[0].getAccessibleText()).toBe('Connect, done');
    expect(await (await horizontal.getSteps())[2].getAccessibleText()).toBe('Load');
  });

  it('emits the step picked, never the current one', async () => {
    const { horizontal, host } = await setup();
    await (await horizontal.getSteps())[1].click();
    expect(host.picked()).toBeNull();
    await (await horizontal.getSteps())[3].click();
    expect(host.picked()).toBe(3);
    expect(await currentIndex(horizontal)).toBe(3);
    expect(await (await horizontal.getSteps())[2].isDone()).toBe(true);
  });

  it('vertical: a heading that names the navigation; the steps after reached are disabled', async () => {
    const { vertical, fixture } = await setup();
    expect(await vertical.getOrientation()).toBe('vertical');
    expect(await vertical.getHeading()).toBe('Set up Oracle');
    const el = fixture.nativeElement.querySelector('opor-stepper.v') as HTMLElement;
    const heading = el.querySelector(`#${el.getAttribute('aria-labelledby')}`);
    expect(heading?.textContent?.trim()).toBe('Set up Oracle');
    expect(heading?.getAttribute('aria-hidden')).toBe('true');
    expect(await (await vertical.getSteps())[1].isDone()).toBe(true);
    expect(await (await vertical.getSteps())[2].isDisabled()).toBe(false);
    expect(await (await vertical.getSteps())[3].isDisabled()).toBe(true);
  });

  it('is named by label when it has no heading', async () => {
    const { host, horizontal, vertical, fixture } = await setup();
    host.label.set('Set up Oracle steps');
    host.heading.set(undefined);
    expect(await horizontal.getLabel()).toBe('Set up Oracle steps');
    expect(await vertical.getLabel()).toBe('Steps');
    const el = fixture.nativeElement.querySelector('opor-stepper.v') as HTMLElement;
    expect(el.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('speaks the language of OporI18n', async () => {
    const { horizontal } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    expect(await horizontal.getLabel()).toBe('Pasos');
    expect(await (await horizontal.getSteps())[0].getAccessibleText()).toBe('Connect, completado');
  });

  it('is a navigation landmark with no axe violations, in both orientations', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('opor-stepper')?.getAttribute('role')).toBe('navigation');
    await expect(root).toHaveNoAxeViolations();
    host.orientation.set('horizontal');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
