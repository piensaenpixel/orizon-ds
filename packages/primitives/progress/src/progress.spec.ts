import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporMeterPrimitive, OporProgressBarPrimitive } from './progress';

@Component({
  imports: [OporProgressBarPrimitive, OporMeterPrimitive],
  template: `
    <div class="steps" oporProgressBarPrimitive #p="oporProgressBarPrimitive" label="Analyzing history" isLabelVisible [value]="value()" [max]="7" [valueText]="text()">
      <span [id]="p.labelId">Analyzing history</span>
    </div>
    <div class="busy" oporProgressBarPrimitive label="Reading snapshots" [value]="null"></div>
    <div class="cpu" oporMeterPrimitive label="CPU" [value]="164"></div>
    <div class="none" oporMeterPrimitive [value]="null" labelledBy="cap"></div>
    <span id="cap">Cores</span>
    <div class="deco" oporMeterPrimitive isDecorative [value]="4" [max]="12"></div>
  `,
})
class Host {
  readonly value = signal(3);
  readonly text = signal<string | null>('3 of 7 steps');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, q };
}

describe('OporProgressBarPrimitive and OporMeterPrimitive', () => {
  it('puts the role and the values on the host, named by its visible label', async () => {
    const { q } = await setup();
    const bar = q('.steps');
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('3');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('7');
    expect(bar.getAttribute('aria-valuetext')).toBe('3 of 7 steps');
    expect(bar.hasAttribute('aria-label')).toBe(false);
    expect(q(`#${bar.getAttribute('aria-labelledby')}`).textContent).toBe('Analyzing history');
  });

  it('says the percentage without valueText, in the language of OporI18n', async () => {
    const { fixture, host, q } = await setup();
    host.text.set(null);
    await fixture.whenStable();
    expect(q('.steps').getAttribute('aria-valuetext')).toBe('43%');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(q('.steps').getAttribute('aria-valuetext')).toBe('43 %');
  });

  it('a null value is indeterminate on a ProgressBar: no aria-valuenow, no value text', async () => {
    const { q } = await setup();
    const busy = q('.busy');
    expect(busy.getAttribute('aria-valuenow')).toBeNull();
    expect(busy.getAttribute('aria-valuetext')).toBeNull();
    expect(busy.hasAttribute('data-indeterminate')).toBe(true);
    expect(busy.getAttribute('aria-label')).toBe('Reading snapshots');
  });

  it('a meter clamps its value and reads a null value as the minimum; labelledBy names it', async () => {
    const { q } = await setup();
    expect(q('.cpu').getAttribute('role')).toBe('meter');
    expect(q('.cpu').getAttribute('aria-valuenow')).toBe('100');
    expect(q('.none').getAttribute('aria-valuenow')).toBe('0');
    expect(q('.none').hasAttribute('data-indeterminate')).toBe(false);
    expect(q('.none').getAttribute('aria-labelledby')).toBe('cap');
  });

  it('isDecorative hides it: no role, no values', async () => {
    const { q } = await setup();
    const deco = q('.deco');
    expect(deco.getAttribute('role')).toBeNull();
    expect(deco.getAttribute('aria-hidden')).toBe('true');
    expect(deco.getAttribute('aria-valuenow')).toBeNull();
  });

  it('warns in development when nothing names it', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporMeterPrimitive], template: `<div oporMeterPrimitive [value]="3"></div>` })
    class Nameless {}
    const fixture = TestBed.createComponent(Nameless);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('has no name'), expect.anything());
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
