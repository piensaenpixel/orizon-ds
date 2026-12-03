import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporInputPrimitive } from './input';

@Component({
  imports: [OporInputPrimitive, OporFieldPrimitive, ReactiveFormsModule],
  template: `
    <div oporFieldPrimitive #field="oporFieldPrimitive" label="Notes" hint="Optional" [error]="error()">
      <label [for]="field.labelFor()">Notes</label>
      <textarea oporInputPrimitive [formControl]="notes"></textarea>
      <span [id]="field.hintId">Optional</span>
      @if (field.error()) {
        <span [id]="field.errorId">{{ field.error() }}</span>
      }
    </div>
    <span id="unit">In days</span>
    <input class="loose" oporInputPrimitive aria-label="Retention" [id]="id()" [describedBy]="describedBy()" [isInvalid]="isInvalid()" />
  `,
})
class Host {
  readonly error = signal<string | null>(null);
  readonly id = signal<string | undefined>(undefined);
  readonly describedBy = signal<string | undefined>(undefined);
  readonly isInvalid = signal(false);
  readonly notes = new FormControl('', { nonNullable: true });
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return {
    fixture,
    host: fixture.componentInstance,
    textarea: el.querySelector('textarea') as HTMLTextAreaElement,
    loose: el.querySelector('input.loose') as HTMLInputElement,
  };
}

describe('OporInputPrimitive', () => {
  it('generates an id, or keeps the one you give it', async () => {
    const { fixture, host, loose } = await setup();
    expect(loose.id).toMatch(/^opor-input-/);
    host.id.set('retention');
    await fixture.whenStable();
    expect(loose.id).toBe('retention');
  });

  it('works on a <textarea>, labelled and described by its Field', async () => {
    const { fixture, host, textarea } = await setup();
    expect((document.querySelector('label') as HTMLLabelElement).htmlFor).toBe(textarea.id);
    expect(textarea.getAttribute('aria-describedby')).toMatch(/-hint$/);
    host.error.set('Too long.');
    await fixture.whenStable();
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(textarea.getAttribute('aria-describedby')).toMatch(/-error .*-hint$/);
  });

  it('outside a Field: isInvalid sets aria-invalid, describedBy sets aria-describedby, none of them by default', async () => {
    const { fixture, host, loose } = await setup();
    expect(loose.hasAttribute('aria-invalid')).toBe(false);
    expect(loose.hasAttribute('aria-describedby')).toBe(false);
    expect(loose.hasAttribute('aria-required')).toBe(false);
    host.isInvalid.set(true);
    host.describedBy.set('unit');
    await fixture.whenStable();
    expect(loose.getAttribute('aria-invalid')).toBe('true');
    expect(loose.getAttribute('aria-describedby')).toBe('unit');
  });

  it('keeps the native value accessor of reactive forms', async () => {
    const { fixture, host, textarea } = await setup();
    textarea.value = 'Seen on Monday';
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.notes.value).toBe('Seen on Monday');
    host.notes.setValue('Reviewed');
    await fixture.whenStable();
    expect(textarea.value).toBe('Reviewed');
  });

  it('has no axe violations, valid or not', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.error.set('Too long.');
    host.isInvalid.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
