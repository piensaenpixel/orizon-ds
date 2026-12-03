import { Component, EventEmitter, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporSegmentPrimitive, OporSegmentedPrimitive } from './segmented';

@Component({
  imports: [OporSegmentedPrimitive, OporSegmentPrimitive],
  template: `
    <div oporSegmentedPrimitive label="Environment" [disabled]="groupDisabled()" [(value)]="env">
      <button oporSegmentPrimitive value="PRO">PRO</button>
      <button oporSegmentPrimitive value="PRE" [disabled]="preDisabled()">PRE</button>
      <button oporSegmentPrimitive value="DEV">DEV</button>
    </div>
  `,
})
class Host {
  readonly env = signal<string | null | undefined>(undefined);
  readonly groupDisabled = signal(false);
  readonly preDisabled = signal(true);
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
  };
}

describe('OporSegmentedPrimitive and OporSegmentPrimitive', () => {
  it('is a named radio group of native buttons that never submit', async () => {
    const { group, radios } = await setup();
    expect(group.getAttribute('aria-label')).toBe('Environment');
    expect(radios.every((r) => r.getAttribute('type') === 'button')).toBe(true);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
    expect(radios[1].disabled).toBe(true);
  });

  it('has one Tab stop: the first enabled option, then the selected one', async () => {
    const { fixture, host, radios } = await setup();
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    host.env.set('DEV');
    await fixture.whenStable();
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, -1, 0]);
    expect(radios[2].hasAttribute('data-selected')).toBe(true);
  });

  it('selects on click and writes [(value)]', async () => {
    const { fixture, host, radios } = await setup();
    radios[2].click();
    await fixture.whenStable();
    expect(host.env()).toBe('DEV');
    expect(radios[2].getAttribute('aria-checked')).toBe('true');
  });

  it('moves and selects with left and right, wrapping and skipping disabled options; Home and End; not up and down', async () => {
    const { fixture, host, radios } = await setup();
    radios[0].focus();
    key(radios[0], 'ArrowRight');
    await fixture.whenStable();
    expect(host.env()).toBe('DEV');
    expect(document.activeElement).toBe(radios[2]);
    key(radios[2], 'ArrowRight');
    await fixture.whenStable();
    expect(host.env()).toBe('PRO');
    key(radios[0], 'End');
    await fixture.whenStable();
    expect(host.env()).toBe('DEV');
    key(radios[2], 'Home');
    await fixture.whenStable();
    expect(host.env()).toBe('PRO');
    expect(key(radios[0], 'ArrowDown').defaultPrevented).toBe(false);
    expect(key(radios[0], 'ArrowUp').defaultPrevented).toBe(false);
    expect(host.env()).toBe('PRO');
  });

  it('follows the reading direction: in RTL ArrowLeft goes to the next option', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'rtl', change: new EventEmitter() } }] });
    const { fixture, host, radios } = await setup();
    key(radios[0], 'ArrowLeft');
    await fixture.whenStable();
    expect(host.env()).toBe('DEV');
  });

  it('a disabled group disables every option and says so', async () => {
    const { fixture, host, group, radios } = await setup();
    host.groupDisabled.set(true);
    await fixture.whenStable();
    expect(group.getAttribute('aria-disabled')).toBe('true');
    expect(radios.every((r) => r.disabled)).toBe(true);
  });

  it('inside a Field it is labelled by the Field label and described by its error', async () => {
    @Component({
      imports: [OporSegmentedPrimitive, OporSegmentPrimitive, OporFieldPrimitive],
      template: `
        <div oporFieldPrimitive #field="oporFieldPrimitive" label="Oracle version" error="Pick one">
          <span [id]="field.labelId">Oracle version</span>
          <div oporSegmentedPrimitive><button oporSegmentPrimitive value="19c">19c</button><button oporSegmentPrimitive value="23ai">23ai</button></div>
          <span [id]="field.errorId">Pick one</span>
        </div>
      `,
    })
    class InField {}
    const fixture = TestBed.createComponent(InField);
    await fixture.whenStable();
    const group = (fixture.nativeElement as HTMLElement).querySelector('[role="radiogroup"]') as HTMLElement;
    expect(group.getAttribute('aria-labelledby')).toContain('-label');
    expect(group.hasAttribute('aria-label')).toBe(false);
    expect(group.getAttribute('aria-describedby')).toContain('-error');
    expect(group.getAttribute('aria-invalid')).toBe('true');
  });

  it('is a form control: the form writes the value without emitting, the person changes it, touched when focus leaves', async () => {
    @Component({
      imports: [OporSegmentedPrimitive, OporSegmentPrimitive, ReactiveFormsModule],
      template: `
        <div oporSegmentedPrimitive label="Version" [formControl]="control" (valueChange)="emitted = emitted + 1">
          <button oporSegmentPrimitive value="19c">19c</button>
          <button oporSegmentPrimitive value="23ai">23ai</button>
        </div>
        <button class="after">After</button>
      `,
    })
    class Form {
      readonly control = new FormControl<string | null>('23ai');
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
    expect(fixture.componentInstance.control.value).toBe('19c');
    expect(fixture.componentInstance.emitted).toBe(1);
    radios[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: el.querySelector('.after') }));
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(radios.every((r) => r.disabled)).toBe(true);
  });

  it('warns in development about a group without a name and a segment without a value', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporSegmentedPrimitive, OporSegmentPrimitive],
      template: `<div oporSegmentedPrimitive><button oporSegmentPrimitive>No value</button></div>`,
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
    host.env.set('PRO');
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.groupDisabled.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
