import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporTogglePrimitive } from './toggle';

@Component({
  imports: [OporTogglePrimitive, OporFieldPrimitive],
  template: `
    <button
      class="plain"
      oporTogglePrimitive
      label="Active"
      [disabled]="disabled()"
      [isDisabledInteractive]="interactive()"
      [(isChecked)]="on"
      (click)="clicks = clicks + 1"
    ></button>
    <div class="row"><span id="row-title">Auto-scale</span><button oporTogglePrimitive labelledBy="row-title"></button></div>
    <div oporFieldPrimitive #field="oporFieldPrimitive" label="Notify me" hint="By email" [error]="error()">
      <label [for]="field.labelFor()">Notify me</label>
      <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the Field's <label for> -->
      <button class="in-field" oporTogglePrimitive></button>
      <span [id]="field.hintId">By email</span>
      @if (error()) {
        <span [id]="field.errorId">{{ error() }}</span>
      }
    </div>
  `,
})
class Host {
  readonly on = signal(false);
  readonly disabled = signal(false);
  readonly interactive = signal(false);
  readonly error = signal<string | null>(null);
  clicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    plain: el.querySelector('.plain') as HTMLButtonElement,
    row: el.querySelector('.row button') as HTMLButtonElement,
    inField: el.querySelector('.in-field') as HTMLButtonElement,
  };
}

describe('OporTogglePrimitive', () => {
  it('is a named switch on a native button that never submits', async () => {
    const { plain, row } = await setup();
    expect(plain.getAttribute('role')).toBe('switch');
    expect(plain.getAttribute('type')).toBe('button');
    expect(plain.getAttribute('aria-label')).toBe('Active');
    expect(plain.getAttribute('aria-checked')).toBe('false');
    expect(row.getAttribute('aria-labelledby')).toBe('row-title');
    expect(row.hasAttribute('aria-label')).toBe(false);
  });

  it('flips on click and writes [(isChecked)]', async () => {
    const { fixture, host, plain } = await setup();
    plain.click();
    await fixture.whenStable();
    expect(host.on()).toBe(true);
    expect(plain.getAttribute('aria-checked')).toBe('true');
    expect(plain.hasAttribute('data-checked')).toBe(true);
    plain.click();
    await fixture.whenStable();
    expect(host.on()).toBe(false);
  });

  it('disabled is native; with isDisabledInteractive it stays focusable, says aria-disabled and ignores clicks', async () => {
    const { fixture, host, plain } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(plain.disabled).toBe(true);
    expect(plain.hasAttribute('aria-disabled')).toBe(false);
    host.interactive.set(true);
    await fixture.whenStable();
    expect(plain.disabled).toBe(false);
    expect(plain.getAttribute('aria-disabled')).toBe('true');
    expect(plain.hasAttribute('data-disabled')).toBe(true);
    plain.focus();
    expect(document.activeElement).toBe(plain);
    plain.click();
    await fixture.whenStable();
    expect(host.on()).toBe(false);
    expect(host.clicks).toBe(0);
    // A middle click is swallowed too
    const aux = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    plain.dispatchEvent(aux);
    expect(aux.defaultPrevented).toBe(true);
  });

  it('inside a Field: the label points at it, the hint and error describe it, the error marks it invalid', async () => {
    const { fixture, host, el, inField } = await setup();
    const label = el.querySelector('label') as HTMLLabelElement;
    expect(label.htmlFor).toBe(inField.id);
    expect(inField.getAttribute('aria-describedby')).toContain('-hint');
    host.error.set('Pick one');
    await fixture.whenStable();
    expect(inField.getAttribute('aria-invalid')).toBe('true');
    expect(inField.getAttribute('aria-describedby')?.split(' ')[0]).toContain('-error');
    label.click();
    await fixture.whenStable();
    expect(inField.getAttribute('aria-checked')).toBe('true');
  });

  it('is a form control: the form writes without emitting, the person changes it, the form disables it', async () => {
    @Component({
      imports: [OporTogglePrimitive, ReactiveFormsModule],
      template: `<button oporTogglePrimitive label="Active" [formControl]="control" (isCheckedChange)="emitted = emitted + 1"></button>`,
    })
    class Form {
      readonly control = new FormControl(false);
      emitted = 0;
    }
    const fixture = TestBed.createComponent(Form);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
    fixture.componentInstance.control.setValue(true);
    await fixture.whenStable();
    expect(button.getAttribute('aria-checked')).toBe('true');
    expect(fixture.componentInstance.emitted).toBe(0);
    fixture.componentInstance.control.setValue(false);
    await fixture.whenStable();
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(true);
    expect(fixture.componentInstance.emitted).toBe(1);
    button.dispatchEvent(new FocusEvent('blur'));
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
  });

  it('emits isCheckedChange when the person changes a value the form wrote', async () => {
    @Component({
      imports: [OporTogglePrimitive, ReactiveFormsModule],
      template: `<button oporTogglePrimitive label="Active" [formControl]="control" (isCheckedChange)="changes.push($event)"></button>`,
    })
    class Form {
      readonly control = new FormControl(true);
      readonly changes: boolean[] = [];
    }
    const fixture = TestBed.createComponent(Form);
    await fixture.whenStable();
    ((fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(false);
    expect(fixture.componentInstance.changes).toEqual([false]);
  });

  it('warns in development when nothing names it', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporTogglePrimitive], template: `<!-- eslint-disable-next-line @angular-eslint/template/elements-content -- unnamed on purpose -->
<button oporTogglePrimitive></button><button oporTogglePrimitive aria-label="Named"></button>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('needs a name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations, off, on, disabled and disabled-interactive', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.on.set(true);
    host.error.set('Pick one');
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.interactive.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
