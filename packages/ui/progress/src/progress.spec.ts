import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporMeterHarness, OporProgressBarHarness } from '@opor/ui/progress/testing';
import { OporMeter, OporProgressBar, type OporProgressTone } from './progress';

@Component({
  imports: [OporProgressBar, OporMeter],
  template: `
    <opor-progress-bar label="Analyzing history" [value]="value()" [max]="7" [valueText]="value() + ' of 7 steps'" isLabelVisible isValueVisible />
    <opor-progress-bar label="Reading snapshots" [value]="null" />
    <opor-meter label="CPU" [value]="64" [tone]="tone()" isLabelVisible isValueVisible isInline labelWidth="80" [mark]="50" />
    <opor-meter isDecorative [value]="4" [max]="12" size="sm" [hasEndMark]="false" />
    <opor-progress-bar label="Initiative stage" [value]="2" [max]="5" [segments]="5" valueText="Stage 2 of 5" isValueVisible tone="green" />
  `,
})
class Host {
  readonly value = signal(3);
  readonly tone = signal<OporProgressTone>('violet');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporProgressBar and OporMeter', () => {
  it('a progress bar is named by its visible label and says its value text', async () => {
    const { loader, el, fixture, host } = await setup();
    const bar = await loader.getHarness(OporProgressBarHarness.with({ label: 'Analyzing history' }));
    expect(await bar.getValue()).toBe(3);
    expect(await bar.getMax()).toBe(7);
    expect(await bar.getValueText()).toBe('3 of 7 steps');
    expect(await bar.getShownValue()).toBe('3 of 7 steps');
    expect(await bar.getTone()).toBe('neutral');
    expect(await bar.getSize()).toBe('md');
    const node = el.querySelector('opor-progress-bar') as HTMLElement;
    expect(node.getAttribute('role')).toBe('progressbar');
    expect(node.querySelector(`#${node.getAttribute('aria-labelledby')}`)?.textContent).toBe('Analyzing history');
    expect((node.querySelector('.fill') as HTMLElement).style.transform).toContain('scaleX(0.428');
    host.value.set(7);
    await fixture.whenStable();
    expect((node.querySelector('.fill') as HTMLElement).style.transform).toBe('scaleX(1)');
  });

  it('is indeterminate with a null value', async () => {
    const { loader } = await setup();
    const busy = await loader.getHarness(OporProgressBarHarness.with({ label: 'Reading snapshots' }));
    expect(await busy.isIndeterminate()).toBe(true);
    expect(await busy.getValue()).toBeNull();
    expect(await busy.getValueText()).toBeNull();
  });

  it('a meter defaults to the percentage, takes its tone and draws a reference mark', async () => {
    const { loader, el, fixture, host } = await setup();
    const cpu = await loader.getHarness(OporMeterHarness.with({ label: 'CPU' }));
    expect(await cpu.getValueText()).toBe('64%');
    expect(await cpu.getShownValue()).toBe('64%');
    expect(await cpu.getTone()).toBe('violet');
    const node = el.querySelector('opor-meter') as HTMLElement;
    expect(node.getAttribute('role')).toBe('meter');
    expect((node.querySelector('.label') as HTMLElement).style.width).toBe('80px');
    expect((node.querySelector('.tick') as HTMLElement).style.insetInlineStart).toBe('50%');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    host.tone.set('pink' as OporProgressTone);
    await fixture.whenStable();
    expect(await cpu.getTone()).toBe('neutral');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('isDecorative hides it from screen readers; hasEndMark=false drops the end mark', async () => {
    const { loader, el } = await setup();
    const [, deco] = await loader.getAllHarnesses(OporMeterHarness);
    expect(await deco.isDecorative()).toBe(true);
    expect(await deco.getLabel()).toBeNull();
    expect(await deco.getSize()).toBe('sm');
    expect(el.querySelectorAll('opor-meter')[1].querySelector('.track')?.hasAttribute('data-end')).toBe(false);
  });

  it('segments draw separate pieces, the ones reached filled', async () => {
    const { loader } = await setup();
    const stage = await loader.getHarness(OporProgressBarHarness.with({ label: 'Initiative stage' }));
    expect(await stage.getSegmentCount()).toBe(5);
    expect(await stage.getFilledSegmentCount()).toBe(2);
    expect(await stage.getShownValue()).toBe('Stage 2 of 5');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
