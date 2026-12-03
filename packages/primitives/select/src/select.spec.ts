import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporSelectListboxPrimitive, OporSelectOptionPrimitive, OporSelectPrimitive, type OporSelectOption } from './select';

interface Db {
  id: number;
  name: string;
}

@Component({
  imports: [OporSelectPrimitive, OporSelectListboxPrimitive, OporSelectOptionPrimitive, OporFieldPrimitive, ReactiveFormsModule],
  template: `
    <div oporFieldPrimitive #field="oporFieldPrimitive" label="Window" hint="How far back" [error]="error()">
      <label [for]="field.labelFor()" [id]="field.labelId">Window</label>
      <button class="window" oporSelectPrimitive #window="oporSelectPrimitive" [options]="windows" [formControl]="windowControl" [listbox]="list">
        {{ window.currentOption()?.label }}
      </button>
      <span [id]="field.hintId">How far back</span>
      @if (field.error()) {
        <span [id]="field.errorId">{{ field.error() }}</span>
      }
    </div>
    <button class="cities" oporSelectPrimitive #cities="oporSelectPrimitive" aria-label="City" [options]="cityNames" [(value)]="city" [listbox]="list">
      {{ cities.currentOption()?.label }}
    </button>
    <button
      class="dbs"
      oporSelectPrimitive
      #dbs="oporSelectPrimitive"
      aria-label="Database"
      [options]="dbOptions"
      [compareWith]="byId"
      [(value)]="db"
      [listbox]="list"
      (closed)="closedCount = closedCount + 1"
    >
      {{ dbs.currentOption()?.label }}
    </button>
    <button class="nums" oporSelectPrimitive #nums="oporSelectPrimitive" aria-label="Limit" [options]="[10, 50]" [value]="limit" [disabled]="disabled()" [listbox]="list">
      {{ nums.currentOption()?.label }}
    </button>

    <!-- One template can serve several Selects: each passes itself through the context of its layer -->
    <ng-template #list>
      <div [oporSelectListboxPrimitive]="openSelect(window, cities, dbs, nums)">
        @for (o of openSelect(window, cities, dbs, nums).items(); track $index) {
          <div [oporSelectOptionPrimitive]="$index">{{ o.label }}</div>
        }
      </div>
    </ng-template>
  `,
})
class Host {
  readonly windows: OporSelectOption[] = [
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days' },
    { value: 'off', label: 'Off', disabled: true },
    { value: '30d', label: 'Last 30 days' },
  ];
  readonly cityNames = ['Amsterdam', 'Athens', 'Berlin', 'Madrid', 'Milan', 'Paris'];
  readonly windowControl = new FormControl('7d', { nonNullable: true });
  readonly error = signal<string | null>(null);
  readonly disabled = signal(false);
  city = 'Madrid';
  readonly dbOptions: OporSelectOption<Db>[] = [
    { value: { id: 1, name: 'PROD' }, label: 'PROD' },
    { value: { id: 2, name: 'DWH' }, label: 'DWH' },
  ];
  // A fresh object from an API, equal by id to the second option
  db: Db = { id: 2, name: 'DWH' };
  readonly byId = (a: Db, b: Db) => a.id === b.id;
  limit = '50' as unknown as number;
  closedCount = 0;

  openSelect<T>(...selects: OporSelectPrimitive<T>[]): OporSelectPrimitive<T> {
    return selects.find((s) => s.isShown()) ?? selects[0];
  }
}

const key = (el: Element, k: string, extra: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra });
  el.dispatchEvent(event);
  return event;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const activeOf = (button: HTMLElement) => document.getElementById(String(button.getAttribute('aria-activedescendant')));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const get = (name: string) => el.querySelector(`button.${name}`) as HTMLButtonElement;
  return { fixture, el, host: fixture.componentInstance, button: get('window'), get };
}

describe('OporSelectPrimitive', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('is a select-only combobox on a button: labelled by its Field, described by the hint, invalid with the error', async () => {
    const { fixture, host, el, button } = await setup();
    expect(button.getAttribute('role')).toBe('combobox');
    expect(button.getAttribute('aria-haspopup')).toBe('listbox');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('type')).toBe('button');
    expect((el.querySelector('label') as HTMLLabelElement).htmlFor).toBe(button.id);
    expect(button.getAttribute('aria-describedby')).toMatch(/-hint$/);
    host.error.set('Pick a window.');
    await fixture.whenStable();
    expect(button.getAttribute('aria-invalid')).toBe('true');
    expect(button.getAttribute('aria-describedby')).toMatch(/-error .*-hint$/);
  });

  it('opens with ArrowDown on the selected option without changing the value; the list is named by the label', async () => {
    const { fixture, el, host, button } = await setup();
    button.focus();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const list = document.getElementById(String(button.getAttribute('aria-controls'))) as HTMLElement;
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('aria-labelledby')).toBe((el.querySelector('label') as HTMLElement).id);
    const active = activeOf(button);
    expect(active?.textContent).toContain('Last 7 days');
    expect(active?.getAttribute('aria-selected')).toBe('true');
    expect(host.windowControl.value).toBe('7d');
    expect(document.activeElement).toBe(button);
  });

  it('skips disabled options, picks with Enter, closes and writes the form control', async () => {
    const { fixture, button, host } = await setup();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    expect(activeOf(button)?.textContent).toContain('Last 30 days');
    key(button, 'Enter');
    await fixture.whenStable();
    expect(host.windowControl.value).toBe('30d');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.textContent).toContain('Last 30 days');
  });

  it('stays at the ends (no wrap), and Home, End, Page Up and Page Down move', async () => {
    const { fixture, get } = await setup();
    const cities = get('cities');
    key(cities, 'End');
    await fixture.whenStable();
    expect(activeOf(cities)?.textContent?.trim()).toBe('Paris');
    key(cities, 'ArrowDown');
    await fixture.whenStable();
    expect(activeOf(cities)?.textContent?.trim()).toBe('Paris');
    key(cities, 'Home');
    await fixture.whenStable();
    expect(activeOf(cities)?.textContent?.trim()).toBe('Amsterdam');
    key(cities, 'PageDown');
    await fixture.whenStable();
    expect(activeOf(cities)?.textContent?.trim()).not.toBe('Amsterdam');
  });

  it('closes with Escape and Alt+Up without changing the value, and the Escape does not travel further', async () => {
    const { fixture, button, host } = await setup();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    key(button, 'ArrowDown');
    const outer = jest.fn();
    document.addEventListener('keydown', outer);
    key(button, 'Escape');
    document.removeEventListener('keydown', outer);
    await fixture.whenStable();
    expect(outer).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(host.windowControl.value).toBe('7d');
    key(button, 'ArrowDown', { altKey: true });
    await fixture.whenStable();
    key(button, 'ArrowUp', { altKey: true });
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await wait(200);
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it('Tab closes it without changing the value and lets focus move on', async () => {
    const { fixture, button, host } = await setup();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    key(button, 'ArrowUp');
    const tab = key(button, 'Tab');
    await fixture.whenStable();
    expect(tab.defaultPrevented).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(host.windowControl.value).toBe('7d');
  });

  it('type-ahead: typing opens on the first match, the same letter cycles, a pause starts again', async () => {
    const { fixture, get } = await setup();
    const cities = get('cities');
    const name = () => activeOf(cities)?.textContent?.trim();
    key(cities, 'm');
    await fixture.whenStable();
    expect(name()).toBe('Milan');
    key(cities, 'm');
    await fixture.whenStable();
    expect(name()).toBe('Madrid');
    await wait(600);
    key(cities, 'b');
    await fixture.whenStable();
    expect(name()).toBe('Berlin');
  });

  it('picks with a click and keeps focus on the button; a click outside closes it', async () => {
    const { fixture, host, get } = await setup();
    const cities = get('cities');
    cities.focus();
    cities.click();
    await fixture.whenStable();
    const athens = Array.from(document.querySelectorAll('[role="option"]')).find((o) => o.textContent?.includes('Athens')) as HTMLElement;
    athens.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    athens.click();
    await fixture.whenStable();
    expect(host.city).toBe('Athens');
    expect(document.activeElement).toBe(cities);
    cities.click();
    await fixture.whenStable();
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(cities.getAttribute('aria-expanded')).toBe('false');
  });

  it('object values: compareWith matches a fresh object to its option; picking emits the option object; (closed) fires', async () => {
    const { fixture, host, get } = await setup();
    const dbs = get('dbs');
    expect(dbs.textContent).toContain('DWH');
    // Without compareWith a string "50" still matches the number 50 (primitives that print the same)
    expect(get('nums').textContent).toContain('50');
    key(dbs, 'Home');
    await fixture.whenStable();
    key(dbs, 'Enter');
    await fixture.whenStable();
    expect(host.db).toBe(host.dbOptions[0].value);
    expect(host.closedCount).toBe(1);
  });

  it('disabled: native disabled and it does not open', async () => {
    const { fixture, host, get } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    const nums = get('nums');
    expect(nums.disabled).toBe(true);
    key(nums, 'ArrowDown');
    await fixture.whenStable();
    expect(nums.getAttribute('aria-expanded')).toBe('false');
  });

  it('follows a form that disables it', async () => {
    const { fixture, host, button } = await setup();
    host.windowControl.disable();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
  });

  it('warns in development about a Select without a name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporSelectPrimitive], template: `<button oporSelectPrimitive [options]="['A']">A</button>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.some((c) => String(c[0]).includes('needs a name'))).toBe(true);
    warn.mockRestore();
  });

  it('the options change while it is open: the highlight stays on a real option, and it closes when none is left', async () => {
    @Component({
      imports: [OporSelectPrimitive, OporSelectListboxPrimitive, OporSelectOptionPrimitive],
      template: `
        <button oporSelectPrimitive #s="oporSelectPrimitive" aria-label="City" [options]="options()" [listbox]="list">x</button>
        <ng-template #list>
          <div [oporSelectListboxPrimitive]="s">
            @for (o of s.items(); track $index) {
              <div [oporSelectOptionPrimitive]="$index">{{ o.label }}</div>
            }
          </div>
        </ng-template>
      `,
    })
    class Changing {
      readonly options = signal(['Amsterdam', 'Athens', 'Berlin', 'Madrid']);
    }
    const fixture = TestBed.createComponent(Changing);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
    key(button, 'End');
    await fixture.whenStable();
    expect(activeOf(button)?.textContent).toContain('Madrid');
    fixture.componentInstance.options.set(['Paris', 'Rome']);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(activeOf(button)).not.toBeNull();
    expect(activeOf(button)?.textContent).toContain('Paris');
    fixture.componentInstance.options.set([]);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-activedescendant')).toBeNull();
  });

  it('inside an open aria-modal dialog, the dialog owns the listbox while it is open', async () => {
    const { fixture, el, button } = await setup();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-owns', 'other');
    document.body.appendChild(dialog);
    dialog.appendChild(el);
    key(button, 'ArrowDown');
    await fixture.whenStable();
    const list = String(button.getAttribute('aria-controls'));
    expect(dialog.getAttribute('aria-owns')).toBe(`other ${list}`);
    key(button, 'Escape');
    await fixture.whenStable();
    expect(dialog.getAttribute('aria-owns')).toBe('other');
    dialog.remove();
  });

  it('on a native button, the keyup of Space is prevented (Firefox would click it and close the list)', async () => {
    const { button } = await setup();
    const up = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
    button.dispatchEvent(up);
    expect(up.defaultPrevented).toBe(true);
  });

  it('label and labelledBy name it, and follow changes', async () => {
    @Component({
      imports: [OporSelectPrimitive],
      template: `<span id="a">A</span><span id="b">B</span>
        <button class="by" oporSelectPrimitive [options]="['x']" [labelledBy]="by()">x</button>
        <button class="label" oporSelectPrimitive [options]="['x']" [label]="name()">x</button>`,
    })
    class Named {
      readonly by = signal('a');
      readonly name = signal('City');
    }
    const fixture = TestBed.createComponent(Named);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const by = el.querySelector('.by') as HTMLElement;
    const label = el.querySelector('.label') as HTMLElement;
    expect(by.getAttribute('aria-labelledby')).toBe('a');
    expect(label.getAttribute('aria-label')).toBe('City');
    fixture.componentInstance.by.set('b');
    fixture.componentInstance.name.set('Town');
    await fixture.whenStable();
    expect(by.getAttribute('aria-labelledby')).toBe('b');
    expect(label.getAttribute('aria-label')).toBe('Town');
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, button } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    key(button, 'ArrowDown');
    await fixture.whenStable();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await expect(document.querySelector('[role="listbox"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
