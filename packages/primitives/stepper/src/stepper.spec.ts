import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporStepPrimitive, OporStepperPrimitive } from './stepper';

@Component({
  imports: [OporStepperPrimitive, OporStepPrimitive],
  template: `
    <nav oporStepperPrimitive [current]="current()" [reached]="reached()" [label]="label()" (stepChange)="picked.set($event)">
      <ol>
        @for (step of steps; track $index) {
          <li>
            <button oporStepPrimitive [index]="$index" #s="oporStepPrimitive">
              {{ step }}
              @if (s.isDone()) {
                <span class="hidden">{{ s.stepper?.messages()?.done }}</span>
              }
            </button>
          </li>
        }
      </ol>
    </nav>
    <div class="custom" oporStepperPrimitive aria-labelledby="t"><span id="t">Set up</span></div>
  `,
})
class Host {
  readonly steps = ['Connect', 'Choose sources', 'Load', 'Review'];
  readonly current = signal(1);
  readonly reached = signal<number | undefined>(undefined);
  readonly label = signal<string | undefined>(undefined);
  readonly picked = signal<number | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    nav: el.querySelector('nav') as HTMLElement,
    buttons: Array.from(el.querySelectorAll<HTMLButtonElement>('nav button')),
  };
}

describe('OporStepperPrimitive and OporStepPrimitive', () => {
  it('names the nav "Steps" by default, or by label; a nav needs no role, another element gets role="navigation"', async () => {
    const { fixture, host, nav, el } = await setup();
    expect(nav.hasAttribute('role')).toBe(false);
    expect(nav.getAttribute('aria-label')).toBe('Steps');
    host.label.set('Set up Oracle');
    await fixture.whenStable();
    expect(nav.getAttribute('aria-label')).toBe('Set up Oracle');
    expect(el.querySelector('.custom')?.getAttribute('role')).toBe('navigation');
  });

  it('marks the current step with aria-current="step" and the steps before it as done', async () => {
    const { buttons } = await setup();
    expect(buttons.map((b) => b.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
    expect(buttons.map((b) => b.hasAttribute('data-done'))).toEqual([true, false, false, false]);
    expect(buttons.every((b) => b.getAttribute('type') === 'button')).toBe(true);
    expect(buttons[0].textContent).toContain(', done');
    expect(buttons[2].textContent).not.toContain(', done');
  });

  it('emits the step picked, never the current one', async () => {
    const { buttons, host } = await setup();
    buttons[1].click();
    expect(host.picked()).toBeNull();
    buttons[3].click();
    expect(host.picked()).toBe(3);
    buttons[0].click();
    expect(host.picked()).toBe(0);
  });

  it('with reached: every step up to it is done and can be picked, the later ones are disabled', async () => {
    const { fixture, host, buttons } = await setup();
    host.current.set(0);
    host.reached.set(2);
    await fixture.whenStable();
    expect(buttons.map((b) => b.hasAttribute('data-done'))).toEqual([false, true, true, false]);
    expect(buttons.map((b) => b.disabled)).toEqual([false, false, false, true]);
    expect(buttons[3].hasAttribute('data-disabled')).toBe(true);
    buttons[2].click();
    expect(host.picked()).toBe(2);
  });

  it('writes the hidden text in the language of OporI18n', async () => {
    const { fixture, nav, buttons } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(nav.getAttribute('aria-label')).toBe('Pasos');
    expect(buttons[0].textContent).toContain(', completado');
  });

  it('warns in development about a step outside a stepper', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporStepPrimitive], template: `<button oporStepPrimitive [index]="0">Alone</button>` })
    class Alone {}
    const fixture = TestBed.createComponent(Alone);
    await fixture.whenStable();
    expect(warn.mock.calls.some((c) => String(c[0]).includes('must be inside'))).toBe(true);
    warn.mockRestore();
  });

  it('has no axe violations, with and without reached', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.reached.set(2);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
