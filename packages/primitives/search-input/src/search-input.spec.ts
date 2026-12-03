import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OPOR_ANNOUNCE_COUNT_MS, OporAnnouncer } from '@opor/primitives/core';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { provideOporI18n } from '@opor/primitives/i18n';
import { OporSearchInputClearPrimitive, OporSearchInputControlPrimitive, OporSearchInputPrimitive } from './search-input';

@Component({
  imports: [OporSearchInputPrimitive, OporSearchInputControlPrimitive, OporSearchInputClearPrimitive, OporFieldPrimitive, ReactiveFormsModule],
  template: `
    <div class="plain" oporSearchInputPrimitive #s="oporSearchInputPrimitive" [resultCount]="count()" [(value)]="query">
      <input oporSearchInputControlPrimitive />
      @if (s.current()) {
        <button oporSearchInputClearPrimitive [attr.aria-label]="s.messages().clear">x</button>
      }
    </div>
    <div class="escape-catcher" role="presentation" (keydown.escape)="escapes = escapes + 1">
      <div oporFieldPrimitive #f="oporFieldPrimitive" label="Schemas" hint="Type a name">
        <label [for]="f.labelFor()" [id]="f.labelId">Schemas</label>
        <span [id]="f.hintId">Type a name</span>
        <div class="field" oporSearchInputPrimitive placeholder="Filter schemas…" [formControl]="control">
          <input oporSearchInputControlPrimitive />
        </div>
      </div>
    </div>
  `,
})
class Host {
  readonly query = signal('');
  readonly count = signal<number | undefined>(undefined);
  readonly control = new FormControl('CORE');
  escapes = 0;
}

const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input'));
};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/** The announcer's text once it reads `expected`, or whatever it reads after the deadline. */
async function announced(announcer: OporAnnouncer, expected: string, deadline = OPOR_ANNOUNCE_COUNT_MS * 6): Promise<string> {
  const end = Date.now() + deadline;
  while (announcer.text !== expected && Date.now() < end) await wait(25);
  return announcer.text;
}

async function setup(locale = 'en') {
  TestBed.configureTestingModule({ providers: [provideOporI18n({ locale })] });
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    plain: el.querySelector('.plain input') as HTMLInputElement,
    inField: el.querySelector('.field input') as HTMLInputElement,
  };
}

describe('OporSearchInputPrimitive', () => {
  it('is a search field named "Search" with the default placeholder, or by the Field around it', async () => {
    const { plain, inField, el } = await setup();
    expect(plain.type).toBe('search');
    expect(plain.getAttribute('aria-label')).toBe('Search');
    expect(plain.getAttribute('placeholder')).toBe('Search…');
    expect(inField.getAttribute('aria-label')).toBeNull();
    expect((el.querySelector('label') as HTMLLabelElement).htmlFor).toBe(inField.id);
    expect(inField.getAttribute('aria-describedby')).toBe(el.querySelector('span')?.id);
    expect(inField.getAttribute('placeholder')).toBe('Filter schemas…');
    expect(inField.value).toBe('CORE');
  });

  it('typing emits and tells the form; the clear button empties it and keeps focus in the input', async () => {
    const { fixture, host, plain, inField } = await setup();
    type(plain, 'core');
    await fixture.whenStable();
    expect(host.query()).toBe('core');
    const clear = (fixture.nativeElement as HTMLElement).querySelector('.plain button') as HTMLButtonElement;
    expect(clear.getAttribute('aria-controls')).toBe(plain.id);
    expect(clear.getAttribute('aria-label')).toBe('Clear search');
    clear.click();
    await fixture.whenStable();
    expect(host.query()).toBe('');
    expect(document.activeElement).toBe(plain);
    type(inField, 'BATCH');
    expect(host.control.value).toBe('BATCH');
  });

  it('Escape empties it and stops there; with nothing typed it goes on', async () => {
    const { fixture, host, inField } = await setup();
    const esc = () => inField.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    esc();
    await fixture.whenStable();
    expect(host.control.value).toBe('');
    expect(host.escapes).toBe(0);
    esc();
    expect(host.escapes).toBe(1);
  });

  it('announces the result count after the person types', async () => {
    const { fixture, host, plain } = await setup();
    const announcer = TestBed.inject(OporAnnouncer);
    host.count.set(3);
    await fixture.whenStable();
    await wait(150);
    expect(announcer.text).toBe('');
    type(plain, 'co');
    await fixture.whenStable();
    // Once typing pauses
    await wait(150);
    expect(announcer.text).toBe('');
    // A timer can fire late on a busy machine, so the announcement is awaited with a deadline
    expect(await announced(announcer, '3 results')).toBe('3 results');
    host.count.set(0);
    await fixture.whenStable();
    expect(await announced(announcer, 'No results')).toBe('No results');
  });

  it('speaks Spanish', async () => {
    const { plain } = await setup('es');
    expect(plain.getAttribute('aria-label')).toBe('Buscar');
    expect(plain.getAttribute('placeholder')).toBe('Buscar…');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
