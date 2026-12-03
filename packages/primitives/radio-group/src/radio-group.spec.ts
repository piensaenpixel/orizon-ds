import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporRadioGroupPrimitive, OporRadioPrimitive } from './radio-group';

interface Answer {
  id: string;
}

@Component({
  imports: [OporRadioGroupPrimitive, OporRadioPrimitive, ReactiveFormsModule],
  template: `
    <span id="question">Is this expected?</span>
    <div class="answer" oporRadioGroupPrimitive labelledBy="question" [(value)]="answer" [disabled]="disabled()" [isRequired]="isRequired()" [isInvalid]="isInvalid()">
      <label><input type="radio" oporRadioPrimitive value="yes" />Yes</label>
      <label><input type="radio" oporRadioPrimitive value="no" />No</label>
      <label><input type="radio" oporRadioPrimitive value="unknown" [disabled]="true" />I don't know</label>
    </div>
    <div class="form" oporRadioGroupPrimitive aria-label="Frequency" name="frequency" [formControl]="frequency">
      <label><input type="radio" oporRadioPrimitive value="hourly" />Hourly</label>
      <label><input type="radio" oporRadioPrimitive value="daily" />Daily</label>
    </div>
    <div class="objects" oporRadioGroupPrimitive aria-label="Answer" [compareWith]="byId" [value]="fresh">
      <label><input type="radio" oporRadioPrimitive [value]="answers[0]" />A</label>
      <label><input type="radio" oporRadioPrimitive [value]="answers[1]" />B</label>
    </div>
  `,
})
class Host {
  answer: string | null = null;
  readonly disabled = signal(false);
  readonly isRequired = signal(false);
  readonly isInvalid = signal(false);
  readonly frequency = new FormControl('daily', { nonNullable: true });
  readonly answers: Answer[] = [{ id: 'a' }, { id: 'b' }];
  readonly fresh: Answer = { id: 'b' };
  readonly byId = (a: Answer, b: Answer) => a.id === b.id;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const radios = (group: string) => Array.from(el.querySelectorAll<HTMLInputElement>(`.${group} input`));
  return { fixture, el, host: fixture.componentInstance, radios, group: (name: string) => el.querySelector(`.${name}`) as HTMLElement };
}

describe('OporRadioGroupPrimitive', () => {
  it('is a radiogroup named by its label, with native radios that share a generated name', async () => {
    const { group, radios } = await setup();
    const answer = group('answer');
    expect(answer.getAttribute('role')).toBe('radiogroup');
    expect(answer.getAttribute('aria-labelledby')).toBe('question');
    const [yes, no] = radios('answer');
    expect(yes.name).toBeTruthy();
    expect(yes.name).toBe(no.name);
    expect(radios('form')[0].name).toBe('frequency');
    expect(yes.checked || no.checked).toBe(false);
  });

  it('checks a radio from the person, emits the value and leaves a disabled one alone', async () => {
    const { fixture, host, radios } = await setup();
    const [yes, no, unknown] = radios('answer');
    expect(unknown.disabled).toBe(true);
    no.click();
    await fixture.whenStable();
    expect(host.answer).toBe('no');
    expect(no.checked).toBe(true);
    expect(no.hasAttribute('data-checked')).toBe(true);
    yes.click();
    await fixture.whenStable();
    expect(host.answer).toBe('yes');
    expect(no.checked).toBe(false);
  });

  it('drives and follows a reactive form, and the form can disable it', async () => {
    const { fixture, host, radios } = await setup();
    const [hourly, daily] = radios('form');
    expect(daily.checked).toBe(true);
    hourly.click();
    await fixture.whenStable();
    expect(host.frequency.value).toBe('hourly');
    host.frequency.setValue('daily');
    await fixture.whenStable();
    expect(daily.checked).toBe(true);
    expect(hourly.checked).toBe(false);
    host.frequency.disable();
    await fixture.whenStable();
    expect(hourly.disabled && daily.disabled).toBe(true);
  });

  it('emits valueChange when the person changes back a value the form wrote', async () => {
    @Component({
      imports: [OporRadioGroupPrimitive, OporRadioPrimitive, ReactiveFormsModule],
      template: `
        <div oporRadioGroupPrimitive aria-label="Frequency" [formControl]="control" (valueChange)="changes.push($event)">
          <label><input type="radio" oporRadioPrimitive value="hourly" />Hourly</label>
          <label><input type="radio" oporRadioPrimitive value="daily" />Daily</label>
        </div>
      `,
    })
    class Form {
      readonly control = new FormControl('daily', { nonNullable: true });
      readonly changes: string[] = [];
    }
    const fixture = TestBed.createComponent(Form);
    await fixture.whenStable();
    const [hourly] = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('input'));
    hourly.click();
    await fixture.whenStable();
    fixture.componentInstance.control.setValue('daily');
    await fixture.whenStable();
    hourly.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe('hourly');
    expect(fixture.componentInstance.changes).toEqual(['hourly', 'hourly']);
  });

  it('the form control is touched only when focus leaves the group, not when it moves between radios', async () => {
    const { radios, host } = await setup();
    const [hourly, daily] = radios('form');
    hourly.focus();
    hourly.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: daily }));
    expect(host.frequency.touched).toBe(false);
    daily.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    expect(host.frequency.touched).toBe(true);
  });

  it('compareWith matches a fresh object to its radio', async () => {
    const { radios } = await setup();
    expect(radios('objects')[1].checked).toBe(true);
  });

  it('disabled turns off every radio; isRequired and isInvalid go on the group', async () => {
    const { fixture, host, group, radios } = await setup();
    host.disabled.set(true);
    host.isRequired.set(true);
    host.isInvalid.set(true);
    await fixture.whenStable();
    expect(radios('answer').every((r) => r.disabled)).toBe(true);
    expect(group('answer').hasAttribute('data-disabled')).toBe(true);
    expect(group('answer').getAttribute('aria-required')).toBe('true');
    expect(group('answer').getAttribute('aria-invalid')).toBe('true');
  });

  it('warns in development about a group without a name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporRadioGroupPrimitive, OporRadioPrimitive],
      template: `<div oporRadioGroupPrimitive><label><input type="radio" oporRadioPrimitive value="a" />A</label></div>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.some((c) => String(c[0]).includes('needs a name'))).toBe(true);
    warn.mockRestore();
  });

  it('has no axe violations, enabled, checked and disabled', async () => {
    const { fixture, host, radios } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    radios('answer')[0].click();
    host.disabled.set(true);
    host.isInvalid.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
