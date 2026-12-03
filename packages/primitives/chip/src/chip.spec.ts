import { Component, EventEmitter, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporI18n } from '@opor/primitives/i18n';
import { OporChipCheckPrimitive, OporChipGroupPrimitive, OporChipPrimitive, OporChipRemovePrimitive } from './chip';

@Component({
  imports: [OporChipGroupPrimitive, OporChipPrimitive, OporChipCheckPrimitive],
  template: `
    <div oporChipGroupPrimitive label="Reason">
      @for (o of options; track o) {
        <button oporChipPrimitive [selected]="on() === o" [disabled]="o === 'None'" (click)="on.set(o)">{{ o }}</button>
      }
    </div>
    <button oporChipPrimitive variant="action" class="action">Add Jira output</button>
    <button oporChipCheckPrimitive class="check" [(isChecked)]="dwh">DWH</button>
  `,
})
class Host {
  readonly options = ['All', 'Top consumer', 'None', 'Behavior change'];
  readonly on = signal('Top consumer');
  dwh = false;
}

@Component({
  imports: [OporChipRemovePrimitive],
  template: `
    <input class="field" aria-label="Add a recipient" />
    <div class="row">
      @for (m of to(); track m) {
        <span class="chip">{{ m }}<button oporChipRemovePrimitive [text]="m" [focusAfter]="field" (removed)="drop(m)"><span aria-hidden="true">×</span></button></span>
      }
    </div>
  `,
})
class Tags {
  readonly to = signal(['dba@example.com', 'oncall@example.com', 'grace@example.com']);
  field: HTMLElement | null = null;
  drop(m: string) {
    this.to.update((list) => list.filter((x) => x !== m));
  }
}

const key = (el: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    group: el.querySelector('[role=toolbar]') as HTMLElement,
    chips: Array.from(el.querySelectorAll<HTMLButtonElement>('[role=toolbar] button')),
  };
}

describe('Chip primitives', () => {
  afterEach(() => document.body.querySelectorAll('[ng-version]').forEach((n) => n.remove()));

  it('filter chips are toggle buttons that never submit; an action chip has no pressed state', async () => {
    const { el, chips } = await setup();
    expect(chips.every((c) => c.getAttribute('type') === 'button')).toBe(true);
    expect(chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
    expect(chips[2].disabled).toBe(true);
    expect(el.querySelector('.action')?.hasAttribute('aria-pressed')).toBe(false);
  });

  it('a group is a named toolbar with one Tab stop: the selected chip, then the last one focused', async () => {
    const { fixture, group, chips } = await setup();
    expect(group.getAttribute('aria-label')).toBe('Reason');
    expect(chips.map((c) => c.tabIndex)).toEqual([-1, 0, -1, -1]);
    chips[0].focus();
    await fixture.whenStable();
    expect(chips.map((c) => c.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('the arrows move focus without selecting, skip a disabled chip and wrap; Home and End too', async () => {
    const { fixture, host, chips } = await setup();
    chips[1].focus();
    key(chips[1], 'ArrowRight');
    expect(document.activeElement).toBe(chips[3]);
    expect(host.on()).toBe('Top consumer');
    key(chips[3], 'ArrowRight');
    expect(document.activeElement).toBe(chips[0]);
    key(chips[0], 'End');
    expect(document.activeElement).toBe(chips[3]);
    key(chips[3], 'Home');
    expect(document.activeElement).toBe(chips[0]);
    await fixture.whenStable();
    expect(chips[0].tabIndex).toBe(0);
  });

  it('follows the reading direction in RTL', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'rtl', change: new EventEmitter() } }] });
    const { chips } = await setup();
    chips[1].focus();
    key(chips[1], 'ArrowLeft');
    expect(document.activeElement).toBe(chips[3]);
  });

  it('a check chip is a checkbox named by its text, and a form control', async () => {
    const { fixture, host, el } = await setup();
    const check = el.querySelector('.check') as HTMLButtonElement;
    expect(check.getAttribute('role')).toBe('checkbox');
    expect(check.getAttribute('aria-checked')).toBe('false');
    check.click();
    await fixture.whenStable();
    expect(host.dwh).toBe(true);
    expect(check.getAttribute('aria-checked')).toBe('true');

    @Component({
      imports: [OporChipCheckPrimitive, ReactiveFormsModule],
      template: `<button oporChipCheckPrimitive [formControl]="control" (isCheckedChange)="emitted = emitted + 1">PROD-01</button>`,
    })
    class Form {
      readonly control = new FormControl(true);
      emitted = 0;
    }
    const form = TestBed.createComponent(Form);
    await form.whenStable();
    const button = (form.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-checked')).toBe('true');
    expect(form.componentInstance.emitted).toBe(0);
    button.click();
    expect(form.componentInstance.control.value).toBe(false);
    expect(form.componentInstance.emitted).toBe(1);
    form.componentInstance.control.disable();
    await form.whenStable();
    expect(button.disabled).toBe(true);
  });

  it('a remove button is named after its chip; focus goes to the next one, the previous one, then focusAfter', async () => {
    const fixture = TestBed.createComponent(Tags);
    document.body.appendChild(fixture.nativeElement);
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.field = el.querySelector('.field');
    await fixture.whenStable();
    const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('[data-opor-chip-remove]'));
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual(['Remove dba@example.com', 'Remove oncall@example.com', 'Remove grace@example.com']);
    buttons()[1].focus();
    buttons()[1].click();
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove grace@example.com');
    buttons()[1].click();
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove dba@example.com');
    buttons()[0].click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(el.querySelector('.field'));
  });

  it('the remove name speaks Spanish, with lang when the page is in another language', async () => {
    const fixture = TestBed.createComponent(Tags);
    await fixture.whenStable();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('[data-opor-chip-remove]') as HTMLElement;
    expect(button.getAttribute('aria-label')).toBe('Quitar dba@example.com');
    expect(button.getAttribute('lang')).toBe('es');
  });

  it('warns in development about a group without a name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporChipGroupPrimitive, OporChipPrimitive], template: `<div oporChipGroupPrimitive><button oporChipPrimitive>All</button></div>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('needs a name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    const tags = TestBed.createComponent(Tags);
    await tags.whenStable();
    await expect(tags.nativeElement).toHaveNoAxeViolations();
  });
});
