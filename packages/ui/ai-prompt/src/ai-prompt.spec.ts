import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporAiPromptHarness } from '@opor/ui/ai-prompt/testing';
import { OporField } from '@opor/ui/field';
import { OporAiPrompt } from './ai-prompt';

@Component({
  imports: [OporAiPrompt, OporField, ReactiveFormsModule],
  template: `
    <opor-ai-prompt
      class="one"
      label="Ask Acme"
      placeholder="Ask about this database…"
      hint="Enter sends"
      [value]="q()"
      (valueChange)="q.set($event)"
      [loading]="loading()"
      [error]="error()"
      (send)="sent.push($event)"
    />
    <opor-field label="SQL" hint="Shift+Enter for a new line">
      <opor-ai-prompt class="multi" [rows]="3" variant="default" isMono submitVariant="text" submitLabel="Run" [formControl]="sql" (send)="sent.push($event)" />
    </opor-field>
    <opor-ai-prompt class="bare" label="Message" [hasSubmit]="false" (send)="sent.push($event)" />
  `,
})
class Host {
  readonly q = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly sql = new FormControl('', { nonNullable: true });
  readonly sent: string[] = [];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporAiPrompt', () => {
  it('one line: named by label, described by its hint, the AI icon, a "Send" button that is off while empty', async () => {
    const { loader, el } = await setup();
    const prompt = await loader.getHarness(OporAiPromptHarness.with({ label: 'Ask Acme' }));
    expect(await prompt.isMultiline()).toBe(false);
    const ids = await prompt.getDescribedBy();
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual(['Enter sends']);
    expect(await prompt.getSendLabel()).toBe('Send');
    expect(await prompt.isSendDisabled()).toBe(true);
    const host = el.querySelector('opor-ai-prompt.one') as HTMLElement;
    expect(host.getAttribute('data-variant')).toBe('ai');
    expect(host.querySelector('.icon svg')).not.toBeNull();
    expect(host.getAttribute('aria-label')).toBeNull();
  });

  it('typing updates the value; Enter and the button send; loading blocks sending and keeps the button focusable', async () => {
    const { loader, host, fixture } = await setup();
    const prompt = await loader.getHarness(OporAiPromptHarness.with({ label: 'Ask Acme' }));
    await prompt.setValue('Why is it slow?');
    expect(host.q()).toBe('Why is it slow?');
    expect(await prompt.isSendDisabled()).toBe(false);
    await prompt.pressEnter();
    expect(host.sent).toEqual(['Why is it slow?']);
    await prompt.clickSend();
    expect(host.sent).toHaveLength(2);
    host.loading.set(true);
    host.q.set('');
    await fixture.whenStable();
    expect(await prompt.isLoading()).toBe(true);
    const send = fixture.nativeElement.querySelector('opor-ai-prompt.one .send') as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    expect(send.getAttribute('aria-disabled')).toBe('true');
    expect(send.querySelector('.spinner')).not.toBeNull();
    await prompt.setValue('Again');
    await prompt.pressEnter();
    expect(host.sent).toHaveLength(2);
  });

  it('an error that appears later is shown, describes the field, marks it invalid and is announced', async () => {
    const { loader, host, fixture } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    const prompt = await loader.getHarness(OporAiPromptHarness.with({ label: 'Ask Acme' }));
    expect(await prompt.isInvalid()).toBe(false);
    host.error.set('Too long');
    await fixture.whenStable();
    expect(await prompt.getError()).toBe('Too long');
    expect(await prompt.isInvalid()).toBe(true);
    const ids = await prompt.getDescribedBy();
    expect(ids.map((id) => document.getElementById(id)?.textContent?.trim())).toContain('Too long');
    expect(spy).toHaveBeenCalledWith('Too long', null, expect.any(HTMLElement));
  });

  it('rows: a textarea in a Field (label for), Shift+Enter is a new line, a text button, a form control', async () => {
    const { loader, host, fixture } = await setup();
    const prompt = await loader.getHarness(OporAiPromptHarness.with({ label: 'SQL' }));
    expect(await prompt.isMultiline()).toBe(true);
    expect(await prompt.getSendLabel()).toBe('Run');
    await prompt.setValue('SELECT 1');
    expect(host.sql.value).toBe('SELECT 1');
    await prompt.pressEnter(true);
    expect(host.sent).toEqual([]);
    await prompt.pressEnter();
    expect(host.sent).toEqual(['SELECT 1']);
    host.sql.setValue('SELECT 2');
    await fixture.whenStable();
    expect(await prompt.getValue()).toBe('SELECT 2');
    host.sql.disable();
    await fixture.whenStable();
    expect(await prompt.isDisabled()).toBe(true);
  });

  it('without a button Enter still sends', async () => {
    const { loader, host } = await setup();
    const prompt = await loader.getHarness(OporAiPromptHarness.with({ label: 'Message' }));
    expect(await prompt.getSendLabel()).toBeNull();
    await prompt.setValue('Hi');
    await prompt.pressEnter();
    expect(host.sent).toEqual(['Hi']);
  });

  it('has no axe violations', async () => {
    const { el, host, fixture } = await setup();
    host.error.set('Too long');
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
