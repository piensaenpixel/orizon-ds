import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporAiPromptPrimitive } from './ai-prompt';

@Component({
  imports: [OporAiPromptPrimitive, ReactiveFormsModule],
  template: `
    <div oporAiPromptPrimitive #p="oporAiPromptPrimitive" aria-label="Ask Acme" [formControl]="text" [loading]="loading()" [error]="error()" [isSubmittable]="submittable()" [rows]="rows()" [hasLiveLog]="liveLog()" (send)="sent.push($event); onSend()">
      <textarea
        data-opor-prompt-field
        [id]="p.controlId()"
        [value]="p.current()"
        [attr.aria-label]="p.ariaLabel()"
        [attr.aria-describedby]="p.ariaDescribedBy()"
        [attr.aria-invalid]="p.isMarkedInvalid() ? 'true' : null"
        [disabled]="p.isInactive()"
        (input)="p.typed($any($event.target).value)"
        (keydown)="p.keydown($event)"
        (blur)="p.blurred()"
      ></textarea>
      <span>{{ p.messages().send }}</span>
      @if (error()) {
        <span [id]="p.errorId">{{ error() }}</span>
      }
    </div>
  `,
})
class Host {
  readonly text = new FormControl('', { nonNullable: true });
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly submittable = signal<boolean | undefined>(undefined);
  readonly rows = signal<number | undefined>(undefined);
  readonly liveLog = signal(false);
  readonly sent: string[] = [];
  onSend: () => void = () => undefined;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const host = el.querySelector('[oporAiPromptPrimitive]') as HTMLElement;
  const field = el.querySelector('textarea') as HTMLTextAreaElement;
  return { fixture, host: fixture.componentInstance, el, root: host, field };
}

const enter = (shiftKey = false) => new KeyboardEvent('keydown', { key: 'Enter', shiftKey, bubbles: true, cancelable: true });
const type = (field: HTMLTextAreaElement, value: string) => {
  field.value = value;
  field.dispatchEvent(new Event('input'));
};

describe('OporAiPromptPrimitive', () => {
  it('the name goes on the field, off the host; a static aria-label names it', async () => {
    const { root, field } = await setup();
    expect(field.getAttribute('aria-label')).toBe('Ask Acme');
    expect(root.getAttribute('aria-label')).toBeNull();
    expect(field.id).toMatch(/^opor-ai-prompt/);
  });

  it('is a form control: typing tells the form, the form writes the field, disabling turns it off', async () => {
    const { fixture, host, field } = await setup();
    type(field, 'Why is it slow?');
    expect(host.text.value).toBe('Why is it slow?');
    host.text.setValue('Hello');
    await fixture.whenStable();
    expect(field.value).toBe('Hello');
    field.dispatchEvent(new Event('blur'));
    expect(host.text.touched).toBe(true);
    host.text.disable();
    await fixture.whenStable();
    expect(field.disabled).toBe(true);
  });

  it('Enter sends only with text, not while loading; isSubmittable overrides the check', async () => {
    const { fixture, host, field } = await setup();
    field.dispatchEvent(enter());
    expect(host.sent).toEqual([]);
    type(field, 'Hi');
    const e = enter();
    field.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(host.sent).toEqual(['Hi']);
    host.loading.set(true);
    await fixture.whenStable();
    field.dispatchEvent(enter());
    expect(host.sent).toHaveLength(1);
    host.loading.set(false);
    host.submittable.set(false);
    await fixture.whenStable();
    field.dispatchEvent(enter());
    expect(host.sent).toHaveLength(1);
  });

  it('with rows, Shift+Enter is a new line', async () => {
    const { fixture, host, field } = await setup();
    host.rows.set(3);
    await fixture.whenStable();
    type(field, 'SELECT 1');
    const shift = enter(true);
    field.dispatchEvent(shift);
    expect(shift.defaultPrevented).toBe(false);
    expect(host.sent).toEqual([]);
  });

  it('an error that appears later marks it invalid, describes it and is announced; one there from the start is not', async () => {
    const { fixture, host, field } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    host.error.set('Too long');
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Too long');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe('Too long');
  });

  it('says Working and Done itself; a failed send says the error instead of Done', async () => {
    const { fixture, host } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    host.loading.set(true);
    await fixture.whenStable();
    host.loading.set(false);
    host.error.set('The agent is not available');
    await fixture.whenStable();
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['Working…', 'The agent is not available']);
    spy.mockClear();
    host.loading.set(true);
    await fixture.whenStable();
    host.error.set(null);
    host.loading.set(false);
    await fixture.whenStable();
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['Working…', 'Done']);
  });

  it('says the error again on every failed send, even with the same text', async () => {
    const { fixture, host, field } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    host.onSend = () => host.error.set('Name the table');
    type(field, 'x');
    field.dispatchEvent(enter());
    await fixture.whenStable();
    field.dispatchEvent(enter());
    await fixture.whenStable();
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['Name the table', 'Name the table']);
    spy.mockClear();
    host.onSend = () => host.loading.set(true);
    field.dispatchEvent(enter());
    await fixture.whenStable();
    host.loading.set(false);
    await fixture.whenStable();
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['Working…', 'Name the table']);
  });

  it('with hasLiveLog it leaves Working and Done to the log, but still says errors', async () => {
    const { fixture, host } = await setup();
    host.liveLog.set(true);
    await fixture.whenStable();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    host.loading.set(true);
    await fixture.whenStable();
    host.loading.set(false);
    await fixture.whenStable();
    expect(spy).not.toHaveBeenCalled();
    host.loading.set(true);
    await fixture.whenStable();
    host.loading.set(false);
    host.error.set('Try again');
    await fixture.whenStable();
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['Try again']);
  });

  it('its strings follow OporI18n', async () => {
    const { fixture, el } = await setup();
    expect(el.textContent).toContain('Send');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(el.textContent).toContain('Enviar');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
