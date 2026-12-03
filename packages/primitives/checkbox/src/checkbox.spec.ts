import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporCheckboxPrimitive } from './checkbox';

@Component({
  imports: [OporCheckboxPrimitive, OporFieldPrimitive],
  template: `
    <button
      class="text"
      oporCheckboxPrimitive
      #withText="oporCheckboxPrimitive"
      label="Ignored"
      [disabled]="disabled()"
      [isDisabledInteractive]="interactive()"
      [(isChecked)]="on"
      (click)="clicks = clicks + 1"
    >
      <span id="dwh-text">Include DWH</span>
    </button>
    <button class="bare" oporCheckboxPrimitive label="Select PROD_ACME_01"></button>
    <div oporFieldPrimitive #field="oporFieldPrimitive" label="Terms" [error]="error()">
      <label [for]="field.labelFor()">Terms</label>
      <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the Field's <label for> -->
      <button class="in-field" oporCheckboxPrimitive></button>
      @if (error()) {
        <span [id]="field.errorId">{{ error() }}</span>
      }
    </div>
    <div class="group" oporFieldPrimitive #group="oporFieldPrimitive" label="Sources">
      <span [id]="group.labelId">Sources</span>
      <button class="own" oporCheckboxPrimitive #own="oporCheckboxPrimitive"><span id="awr-text">AWR</span></button>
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
  const el = fixture.nativeElement as HTMLElement;
  fixture.detectChanges();
  // What the UI does: it gives the id of its own visible text
  const directives = fixture.debugElement.queryAll((d) => d.nativeElement?.matches?.('.text, .own'));
  directives[0].injector.get(OporCheckboxPrimitive).useOwnText(() => 'dwh-text');
  directives[1].injector.get(OporCheckboxPrimitive).useOwnText(() => 'awr-text');
  await fixture.whenStable();
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    text: el.querySelector('.text') as HTMLButtonElement,
    bare: el.querySelector('.bare') as HTMLButtonElement,
    inField: el.querySelector('.in-field') as HTMLButtonElement,
    own: el.querySelector('.own') as HTMLButtonElement,
    group: el.querySelector('.group') as HTMLElement,
  };
}

describe('OporCheckboxPrimitive', () => {
  it('is a checkbox on a native button that never submits', async () => {
    const { text, bare } = await setup();
    expect(text.getAttribute('role')).toBe('checkbox');
    expect(text.getAttribute('type')).toBe('button');
    expect(text.getAttribute('aria-checked')).toBe('false');
    expect(bare.getAttribute('aria-label')).toBe('Select PROD_ACME_01');
  });

  it('with text of its own it is named by that text, never by label', async () => {
    const { text } = await setup();
    expect(text.hasAttribute('aria-label')).toBe(false);
    expect(text.getAttribute('aria-labelledby')).toBe('dwh-text');
  });

  it('ticks on click and writes [(isChecked)]', async () => {
    const { fixture, host, text } = await setup();
    text.click();
    await fixture.whenStable();
    expect(host.on()).toBe(true);
    expect(text.getAttribute('aria-checked')).toBe('true');
    expect(text.hasAttribute('data-checked')).toBe(true);
  });

  it('disabled is native; with isDisabledInteractive it stays focusable, says aria-disabled and ignores clicks', async () => {
    const { fixture, host, text } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(text.disabled).toBe(true);
    host.interactive.set(true);
    await fixture.whenStable();
    expect(text.disabled).toBe(false);
    expect(text.getAttribute('aria-disabled')).toBe('true');
    text.focus();
    expect(document.activeElement).toBe(text);
    text.click();
    await fixture.whenStable();
    expect(host.on()).toBe(false);
    expect(host.clicks).toBe(0);
  });

  it('without text, a Field labels it with <label for>; its error marks it invalid', async () => {
    const { fixture, host, el, inField } = await setup();
    expect((el.querySelector('label') as HTMLLabelElement).htmlFor).toBe(inField.id);
    host.error.set('Accept the terms');
    await fixture.whenStable();
    expect(inField.getAttribute('aria-invalid')).toBe('true');
    expect(inField.getAttribute('aria-describedby')).toContain('-error');
  });

  it('with text, a Field around it becomes a group named by its label', async () => {
    const { group, own } = await setup();
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-labelledby')).toContain('-label');
    expect(own.getAttribute('aria-labelledby')).toBe('awr-text');
  });

  it('is a form control: the form writes without emitting, the person changes it, the form disables it', async () => {
    @Component({
      imports: [OporCheckboxPrimitive, ReactiveFormsModule],
      template: `<button oporCheckboxPrimitive label="Include DWH" [formControl]="control" (isCheckedChange)="emitted = emitted + 1"></button>`,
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

  it('warns in development when nothing names it', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporCheckboxPrimitive], template: `<!-- eslint-disable-next-line @angular-eslint/template/elements-content -- unnamed on purpose -->
<button oporCheckboxPrimitive></button><button oporCheckboxPrimitive label="Named"></button>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('needs a name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations, unticked, ticked, invalid and disabled-interactive', async () => {
    const { fixture, host, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    host.on.set(true);
    host.error.set('Accept the terms');
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
    host.disabled.set(true);
    host.interactive.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
