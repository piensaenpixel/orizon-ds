import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';
import { OporPasswordInputPrimitive, OporPasswordPrimitive, OporPasswordTogglePrimitive } from './password';

@Component({
  imports: [OporPasswordPrimitive, OporPasswordInputPrimitive, OporPasswordTogglePrimitive, OporFieldPrimitive, ReactiveFormsModule],
  template: `
    <div class="plain" oporPasswordPrimitive #pw="oporPasswordPrimitive" label="Password" [disabled]="disabled()" [(value)]="secret" [(isShown)]="shown">
      <input oporPasswordInputPrimitive />
      <button oporPasswordTogglePrimitive [attr.aria-label]="pw.messages().show" [disabled]="pw.isInactive()">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16" /></svg>
      </button>
    </div>
    <div oporFieldPrimitive #field="oporFieldPrimitive" label="New password" hint="At least 12 characters" [error]="error()">
      <label [for]="field.labelFor()">New password</label>
      <div class="in-field" oporPasswordPrimitive #np="oporPasswordPrimitive" autocomplete="new-password" [formControl]="control">
        <input oporPasswordInputPrimitive />
        <button oporPasswordTogglePrimitive [attr.aria-label]="np.messages().show" [disabled]="np.isInactive()">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16" /></svg>
        </button>
      </div>
      <span [id]="field.hintId">At least 12 characters</span>
      @if (error()) {
        <span [id]="field.errorId">{{ error() }}</span>
      }
    </div>
  `,
})
class Host {
  readonly secret = signal('');
  readonly shown = signal(false);
  readonly disabled = signal(false);
  readonly error = signal<string | null>(null);
  readonly control = new FormControl('');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const q = <E extends Element>(s: string) => el.querySelector(s) as E;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    wrapper: q<HTMLElement>('.plain'),
    input: q<HTMLInputElement>('.plain input'),
    toggle: q<HTMLButtonElement>('.plain button'),
    fieldInput: q<HTMLInputElement>('.in-field input'),
    fieldToggle: q<HTMLButtonElement>('.in-field button'),
  };
}

const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input'));
};

describe('OporPasswordPrimitive', () => {
  it('is a named password input; the wrapper carries no name', async () => {
    const { wrapper, input } = await setup();
    expect(input.type).toBe('password');
    expect(input.getAttribute('aria-label')).toBe('Password');
    expect(input.getAttribute('autocomplete')).toBe('current-password');
    expect(wrapper.hasAttribute('aria-label')).toBe(false);
  });

  it('typing writes [(value)]', async () => {
    const { fixture, host, input } = await setup();
    type(input, 'hunter2');
    await fixture.whenStable();
    expect(host.secret()).toBe('hunter2');
  });

  it('the toggle shows and hides the text: aria-pressed, aria-controls, the same name', async () => {
    const { fixture, host, input, toggle } = await setup();
    expect(toggle.getAttribute('type')).toBe('button');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(input.id);
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
    toggle.click();
    await fixture.whenStable();
    expect(host.shown()).toBe(true);
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
  });

  it('disabled turns off the input and the toggle', async () => {
    const { fixture, host, input, toggle } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect(toggle.disabled).toBe(true);
  });

  it('inside a Field: the label points at the input, the hint and error describe it', async () => {
    const { fixture, host, el, fieldInput } = await setup();
    expect((el.querySelector('label') as HTMLLabelElement).htmlFor).toBe(fieldInput.id);
    expect(fieldInput.hasAttribute('aria-label')).toBe(false);
    expect(fieldInput.getAttribute('autocomplete')).toBe('new-password');
    expect(fieldInput.getAttribute('aria-describedby')).toContain('-hint');
    host.error.set('Too short');
    await fixture.whenStable();
    expect(fieldInput.getAttribute('aria-invalid')).toBe('true');
  });

  it('is a form control: the form writes, typing changes it, blur touches it, the form disables it', async () => {
    const { fixture, host, fieldInput, fieldToggle } = await setup();
    host.control.setValue('from-the-form');
    await fixture.whenStable();
    expect(fieldInput.value).toBe('from-the-form');
    type(fieldInput, 'typed');
    expect(host.control.value).toBe('typed');
    fieldInput.dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
    host.control.disable();
    await fixture.whenStable();
    expect(fieldInput.disabled).toBe(true);
    expect(fieldToggle.disabled).toBe(true);
  });

  it('speaks Spanish with OporI18n', async () => {
    TestBed.inject(OporI18n).locale.set('es');
    const { toggle } = await setup();
    expect(toggle.getAttribute('aria-label')).toBe('Mostrar contraseña');
  });

  it('warns in development when nothing names it', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporPasswordPrimitive, OporPasswordInputPrimitive], template: `<div oporPasswordPrimitive><input oporPasswordInputPrimitive /></div>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('needs a name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations, hidden, shown, invalid and disabled', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.shown.set(true);
    host.error.set('Too short');
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
