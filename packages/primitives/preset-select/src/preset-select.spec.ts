import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { provideOporI18n } from '@opor/primitives/i18n';
import { OPOR_PRESET_CUSTOM, OporPresetSelectPrimitive } from './preset-select';

@Component({
  imports: [OporPresetSelectPrimitive, OporFieldPrimitive, ReactiveFormsModule],
  template: `
    <div oporPresetSelectPrimitive #days="oporPresetSelectPrimitive" label="Days" [presets]="presets()" [(value)]="value">
      <button type="button" [id]="days.controlId()" [attr.aria-label]="days.ariaLabel()">{{ days.listValue() }}</button>
      @if (days.isCustom()) {
        <input [id]="days.freeId()" [attr.aria-label]="days.freeLabel()" [value]="days.freeText()" (input)="days.typed($any($event.target).value)" />
      }
    </div>
    <div oporFieldPrimitive #f="oporFieldPrimitive" label="Retention">
      <span [id]="f.labelId">Retention</span>
      <div oporPresetSelectPrimitive #ret="oporPresetSelectPrimitive" [presets]="['7d', '30d']" [formControl]="control">
        <span hidden [id]="ret.customId">{{ ret.messages().customName }}</span>
        <input class="ret" [attr.aria-labelledby]="ret.freeLabelledBy()" [value]="ret.freeText()" />
      </div>
    </div>
  `,
})
class Host {
  readonly presets = signal<number[]>([7, 30, 1000]);
  readonly value = signal<number | string>(30);
  readonly control = new FormControl<string>('45d');
  readonly days = viewChild.required<OporPresetSelectPrimitive>('days');
  readonly ret = viewChild.required<OporPresetSelectPrimitive<string>>('ret');
}

async function setup(locale = 'en') {
  TestBed.configureTestingModule({ providers: [provideOporI18n({ locale })] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('OporPresetSelectPrimitive', () => {
  it('lists the presets formatted for the language, then "Custom…"', async () => {
    const { host } = await setup();
    expect(host.days().choices()).toEqual([
      { value: '7', label: '7' },
      { value: '30', label: '30' },
      { value: '1000', label: '1,000' },
      { value: OPOR_PRESET_CUSTOM, label: 'Custom…' },
    ]);
    expect(host.days().listValue()).toBe('30');
    expect(host.days().isCustom()).toBe(false);
  });

  it('a pick chooses a preset and emits; "Custom…" shows the free field without changing the value', async () => {
    const { fixture, host } = await setup();
    const changes: unknown[] = [];
    host.days().valueChange.subscribe((v) => changes.push(v));
    host.days().pick('7');
    expect(host.value()).toBe(7);
    host.days().pick(OPOR_PRESET_CUSTOM);
    await fixture.whenStable();
    expect(host.days().isCustom()).toBe(true);
    expect(host.days().listValue()).toBe(OPOR_PRESET_CUSTOM);
    expect(changes).toEqual([7]);
  });

  it('typing keeps the free field open, even on a preset value, and emits numbers for numeric presets', async () => {
    const { fixture, host, el } = await setup();
    host.days().pick(OPOR_PRESET_CUSTOM);
    await fixture.whenStable();
    const input = el.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Custom days');
    input.value = '3';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.value()).toBe(3);
    input.value = '30';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.value()).toBe(30);
    expect(host.days().isCustom()).toBe(true);
    input.value = '30 days';
    input.dispatchEvent(new Event('input'));
    expect(host.value()).toBe('30 days');
  });

  it('a new value from the page decides again: a preset hides the free field', async () => {
    const { fixture, host } = await setup();
    host.value.set(45);
    await fixture.whenStable();
    expect(host.days().isCustom()).toBe(true);
    host.value.set(7);
    await fixture.whenStable();
    expect(host.days().isCustom()).toBe(false);
  });

  it('works with a form; inside a Field the free field is named by the label and "Custom"', async () => {
    const { fixture, host, el } = await setup();
    expect(host.ret().isCustom()).toBe(true);
    const ids = (el.querySelector('.ret')?.getAttribute('aria-labelledby') ?? '').split(' ');
    expect(document.getElementById(ids[0])?.textContent).toBe('Retention');
    expect(el.querySelector(`[id="${ids[1]}"]`)?.textContent).toBe('Custom');
    host.control.setValue('7d');
    await fixture.whenStable();
    expect(host.ret().isCustom()).toBe(false);
    expect(host.ret().fieldLabelling()).toBe('labelledby');
  });

  it('speaks Spanish', async () => {
    const { host } = await setup('es');
    expect(host.days().choices()[3].label).toBe('Personalizado…');
    expect(host.days().choices()[2].label).toBe('1000');
  });

  it('has no axe violations', async () => {
    const { el, host, fixture } = await setup();
    host.days().pick(OPOR_PRESET_CUSTOM);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
