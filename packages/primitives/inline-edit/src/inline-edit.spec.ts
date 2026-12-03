import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporInlineEditPrimitive, type OporInlineEditValidate } from './inline-edit';

@Component({
  imports: [OporInlineEditPrimitive],
  template: `
    <div oporInlineEditPrimitive #edit="oporInlineEditPrimitive" label="Dashboard name" [value]="name()" [validate]="validate()" (save)="saved.push($event); name.set($event)">
      @if (edit.isEditing()) {
        <label [for]="edit.fieldId">Dashboard name</label>
        <input
          data-opor-inline-field
          [id]="edit.fieldId"
          [value]="edit.draft()"
          [attr.aria-invalid]="edit.error() ? 'true' : null"
          [attr.aria-describedby]="edit.error() ? edit.errorId : null"
          (input)="edit.type($any($event.target).value)"
          (keydown)="edit.keydown($event)"
          (blur)="edit.blur()"
        />
        @if (edit.error()) {
          <span [id]="edit.errorId">{{ edit.error() }}</span>
        }
      } @else {
        <h2>{{ name() }}</h2>
        <button type="button" data-opor-inline-rename [attr.aria-label]="edit.renameLabel()" (click)="edit.start()">Rename</button>
      }
    </div>
  `,
})
class Host {
  readonly name = signal('Nightly batch health');
  readonly validate = signal<OporInlineEditValidate | undefined>(undefined);
  readonly saved: string[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const open = async () => {
    (el.querySelector('[data-opor-inline-rename]') as HTMLButtonElement).click();
    await fixture.whenStable();
    return el.querySelector('input') as HTMLInputElement;
  };
  const typeIn = async (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const key = async (target: Element, k: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await fixture.whenStable();
  };
  return { fixture, el, host: fixture.componentInstance, open, typeIn, key };
}

describe('OporInlineEditPrimitive', () => {
  afterEach(() => document.body.querySelectorAll('[ng-version], div[id^="root"]').forEach((n) => n.remove()));

  it('the Rename button is named "Rename <label>"; start opens the field with focus and the name', async () => {
    const { el, open } = await setup();
    expect(el.querySelector('[data-opor-inline-rename]')?.getAttribute('aria-label')).toBe('Rename: Dashboard name');
    const input = await open();
    expect(input.value).toBe('Nightly batch health');
    expect(document.activeElement).toBe(input);
  });

  it('Enter saves the trimmed name and focus goes back to Rename; an unchanged name is not saved', async () => {
    const { el, host, open, typeIn, key } = await setup();
    let input = await open();
    await typeIn(input, '  Weekly CPU ');
    await key(input, 'Enter');
    expect(host.saved).toEqual(['Weekly CPU']);
    expect(document.activeElement).toBe(el.querySelector('[data-opor-inline-rename]'));
    input = await open();
    await key(input, 'Enter');
    expect(host.saved).toEqual(['Weekly CPU']);
  });

  it('Escape cancels; an empty name is refused with an announced error, and a blur puts the old name back', async () => {
    const announce = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    const { el, host, open, typeIn, key, fixture } = await setup();
    let input = await open();
    await typeIn(input, 'Draft');
    await key(input, 'Escape');
    expect(el.querySelector('input')).toBeNull();
    expect(host.saved).toEqual([]);
    expect(document.activeElement).toBe(el.querySelector('[data-opor-inline-rename]'));
    input = await open();
    await typeIn(input, '   ');
    await key(input, 'Enter');
    const err = el.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(err?.textContent).toBe("Dashboard name can't be empty");
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(announce).toHaveBeenCalledWith("Dashboard name can't be empty", expect.anything(), expect.anything());
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(el.querySelector('input')).toBeNull();
    expect(host.name()).toBe('Nightly batch health');
    expect(announce).toHaveBeenLastCalledWith('Kept Nightly batch health', expect.anything(), expect.anything());
  });

  it('validate refuses other names; strings follow the locale', async () => {
    const { fixture, el, host, open, typeIn, key } = await setup();
    host.validate.set((v) => (v.length > 5 ? 'Keep it short' : null));
    await fixture.whenStable();
    const input = await open();
    await typeIn(input, 'Too long a name');
    await key(input, 'Enter');
    expect(el.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toBe('Keep it short');
    await key(input, 'Escape');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(el.querySelector('[data-opor-inline-rename]')?.getAttribute('aria-label')).toBe('Cambiar: Dashboard name');
  });

  it('has no axe violations', async () => {
    const { el, open } = await setup();
    await expect(el).toHaveNoAxeViolations();
    await open();
    await expect(el).toHaveNoAxeViolations();
  });
});
