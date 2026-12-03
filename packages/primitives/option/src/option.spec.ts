import { Component, EventEmitter, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporOptionGroupPrimitive, OporOptionPrimitive } from './option';

@Component({
  imports: [OporOptionGroupPrimitive, OporOptionPrimitive],
  template: `
    <div oporOptionGroupPrimitive label="Where does it run?" [disabled]="groupDisabled()" [(value)]="where">
      <button oporOptionPrimitive value="cloud">Oracle Cloud</button>
      <button oporOptionPrimitive value="onprem">On-premises</button>
      <button oporOptionPrimitive value="other" [disabled]="otherDisabled()">Another cloud</button>
    </div>
    <button oporOptionPrimitive class="single" [selected]="on()" (click)="on.set(!on())">When a metric crosses a threshold</button>
  `,
})
class Host {
  readonly where = signal<string | null | undefined>(undefined);
  readonly on = signal(false);
  readonly groupDisabled = signal(false);
  readonly otherDisabled = signal(true);
}

const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    group: el.querySelector('[role="radiogroup"]') as HTMLElement,
    radios: Array.from(el.querySelectorAll<HTMLButtonElement>('[role="radio"]')),
    single: el.querySelector('.single') as HTMLButtonElement,
  };
}

describe('OporOptionGroupPrimitive and OporOptionPrimitive', () => {
  it('is a named radio group of native buttons that never submit', async () => {
    const { group, radios } = await setup();
    expect(group.getAttribute('aria-label')).toBe('Where does it run?');
    expect(radios).toHaveLength(3);
    expect(radios.every((r) => r.getAttribute('type') === 'button')).toBe(true);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
    expect(radios[2].disabled).toBe(true);
  });

  it('has one Tab stop: the first enabled option when nothing is selected, then the selected one', async () => {
    const { fixture, host, radios } = await setup();
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    host.where.set('onprem');
    await fixture.whenStable();
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
    expect(radios[1].hasAttribute('data-selected')).toBe(true);
  });

  it('keeps the Tab stop on an enabled option when the selected one is disabled', async () => {
    const { fixture, host, radios } = await setup();
    host.where.set('other');
    await fixture.whenStable();
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  });

  it('selects on click and writes [(value)]', async () => {
    const { fixture, host, radios } = await setup();
    radios[1].click();
    await fixture.whenStable();
    expect(host.where()).toBe('onprem');
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
  });

  it('moves and selects with the arrows in both axes, wrapping and skipping disabled options; Home and End', async () => {
    const { fixture, host, radios } = await setup();
    radios[0].focus();
    expect(key(radios[0], 'ArrowRight').defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(host.where()).toBe('onprem');
    expect(document.activeElement).toBe(radios[1]);
    key(radios[1], 'ArrowDown');
    await fixture.whenStable();
    expect(host.where()).toBe('cloud');
    expect(document.activeElement).toBe(radios[0]);
    key(radios[0], 'ArrowUp');
    await fixture.whenStable();
    expect(host.where()).toBe('onprem');
    key(radios[1], 'Home');
    await fixture.whenStable();
    expect(host.where()).toBe('cloud');
    key(radios[0], 'End');
    await fixture.whenStable();
    expect(host.where()).toBe('onprem');
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
  });

  it('leaves other keys and modified arrows alone', async () => {
    const { host, radios } = await setup();
    expect(key(radios[0], 'a').defaultPrevented).toBe(false);
    expect(key(radios[0], 'ArrowRight', { altKey: true }).defaultPrevented).toBe(false);
    expect(host.where()).toBeUndefined();
  });

  it('follows the reading direction: in RTL ArrowLeft goes to the next option', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'rtl', change: new EventEmitter() } }] });
    const { fixture, host, radios } = await setup();
    key(radios[0], 'ArrowLeft');
    await fixture.whenStable();
    expect(host.where()).toBe('onprem');
  });

  it('a disabled group disables every option and says so', async () => {
    const { fixture, host, group, radios } = await setup();
    host.groupDisabled.set(true);
    await fixture.whenStable();
    expect(group.getAttribute('aria-disabled')).toBe('true');
    expect(radios.every((r) => r.disabled)).toBe(true);
    key(radios[0], 'ArrowRight');
    expect(host.where()).toBeUndefined();
  });

  it('on its own is a toggle button with aria-pressed, no role', async () => {
    const { fixture, single } = await setup();
    expect(single.hasAttribute('role')).toBe(false);
    expect(single.hasAttribute('tabindex')).toBe(false);
    expect(single.getAttribute('aria-pressed')).toBe('false');
    single.click();
    await fixture.whenStable();
    expect(single.getAttribute('aria-pressed')).toBe('true');
    expect(single.hasAttribute('data-selected')).toBe(true);
  });

  it('is a form control: the form writes the value without emitting, the person changes it, the form disables it', async () => {
    @Component({
      imports: [OporOptionGroupPrimitive, OporOptionPrimitive, ReactiveFormsModule],
      template: `
        <div oporOptionGroupPrimitive label="Start" [formControl]="control" (valueChange)="emitted = emitted + 1">
          <button oporOptionPrimitive [value]="1">Describe it</button>
          <button oporOptionPrimitive [value]="2">From scratch</button>
        </div>
        <button class="after">After</button>
      `,
    })
    class Form {
      readonly control = new FormControl<number | null>(2);
      emitted = 0;
    }
    const fixture = TestBed.createComponent(Form);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const radios = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
    expect(fixture.componentInstance.emitted).toBe(0);
    radios[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(1);
    expect(fixture.componentInstance.emitted).toBe(1);
    // Touched only when focus leaves the group
    radios[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: radios[1] }));
    expect(fixture.componentInstance.control.touched).toBe(false);
    radios[1].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: el.querySelector('.after') }));
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(radios.every((r) => r.disabled)).toBe(true);
  });

  it('compares object values with compareWith', async () => {
    interface Db {
      id: number;
    }
    @Component({
      imports: [OporOptionGroupPrimitive, OporOptionPrimitive],
      template: `
        <div oporOptionGroupPrimitive label="Database" [value]="value" [compareWith]="byId">
          <button oporOptionPrimitive [value]="a">PROD</button>
          <button oporOptionPrimitive [value]="b">TEST</button>
        </div>
      `,
    })
    class Objects {
      readonly a: Db = { id: 1 };
      readonly b: Db = { id: 2 };
      readonly value: Db = { id: 2 };
      readonly byId = (x: Db, y: Db) => x.id === y.id;
    }
    const fixture = TestBed.createComponent(Objects);
    await fixture.whenStable();
    const radios = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('[role="radio"]'));
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true']);
  });

  it('warns in development about a group without a name and an option without a value', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporOptionGroupPrimitive, OporOptionPrimitive],
      template: `<div oporOptionGroupPrimitive><button oporOptionPrimitive>No value</button></div>
        <div oporOptionGroupPrimitive aria-labelledby="q"><span id="q">Named</span><button oporOptionPrimitive value="a">A</button></div>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.filter((m) => m.includes('needs a name'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('needs a value'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations, empty, selected and disabled', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.where.set('cloud');
    host.on.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.groupDisabled.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
