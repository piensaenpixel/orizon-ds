import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporChatLogHarness, OporChatMessageHarness } from '@opor/ui/chat/testing';
import { OporChatLog } from './chat-log';
import { OporChatMessage } from './chat-message';

type Msg = { from: 'user' | 'assistant'; text: string; code?: string };

@Component({
  imports: [OporChatLog, OporChatMessage],
  template: `
    <button id="prompt">Prompt</button>
    <opor-chat-log label="Conversation with Acme" [isThinking]="thinking()" [returnFocus]="prompt" style="height: 200px">
      @for (m of messages(); track $index) {
        <opor-chat-message [from]="m.from" [code]="m.code">{{ m.text }}</opor-chat-message>
      }
      <opor-chat-message author="Acme support"><span slot="tag">Support notified</span>We are on it.</opor-chat-message>
      @if (hasSuggestion()) {
        <div slot="suggestions"><button id="sugg" (click)="hasSuggestion.set(false)">Why is it slow?</button></div>
      }
    </opor-chat-log>
  `,
})
class Host {
  readonly thinking = signal(false);
  readonly hasSuggestion = signal(true);
  readonly messages = signal<Msg[]>([
    { from: 'user', text: 'Connect me' },
    { from: 'assistant', text: 'Use this', code: 'db01.example.com:1521/ORCL' },
    { from: 'assistant', text: 'Or run', code: 'line 1\nline 2' },
  ]);
  readonly prompt = () => document.getElementById('prompt');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporChatLog and OporChatMessage', () => {
  afterEach(() => document.body.replaceChildren());

  it('the log is named; each message says who said it; the suggestions sit outside the log', async () => {
    const { loader, el } = await setup();
    const chat = await loader.getHarness(OporChatLogHarness.with({ label: 'Conversation with Acme' }));
    const messages = await chat.getMessages();
    expect(messages).toHaveLength(4);
    expect(await messages[0].getFrom()).toBe('user');
    expect(await messages[0].getAuthor()).toBe('You');
    expect(await messages[0].getText()).toBe('Connect me');
    expect(await messages[1].getAuthor()).toBe('Assistant');
    expect(await messages[3].getAuthor()).toBe('Acme support');
    expect(await messages[3].getTag()).toBe('Support notified');
    expect(await messages[3].getText()).toBe('We are on it.');
    expect(el.querySelector('[role="log"] #sugg')).toBeNull();
    expect(el.querySelector('.suggestions #sugg')).not.toBeNull();
  });

  it('one line of code is a CopyInline, several lines a CodeBlock titled "Code"', async () => {
    const { loader, el } = await setup();
    const [, inline, block] = await loader.getAllHarnesses(OporChatMessageHarness);
    expect(await inline.getCodeKind()).toBe('inline');
    expect(await block.getCodeKind()).toBe('block');
    expect(await inline.getText()).toBe('Use this');
    expect(el.querySelector('opor-copy-inline button')?.getAttribute('aria-label')).toBe('Copy code');
    expect(el.querySelector('opor-code-block .title')?.textContent).toBe('Code');
  });

  it('isThinking adds the dots at the end, read as "Thinking…"', async () => {
    const { loader, host, fixture, el } = await setup();
    const chat = await loader.getHarness(OporChatLogHarness);
    expect(await chat.isThinking()).toBe(false);
    host.thinking.set(true);
    await fixture.whenStable();
    expect(await chat.isThinking()).toBe(true);
    const last = el.querySelector('[role="log"] > opor-chat-message:last-of-type') as HTMLElement;
    expect(last.textContent).toContain('Thinking…');
    expect(last.querySelectorAll('.dot[aria-hidden="true"]')).toHaveLength(3);
  });

  it('a used suggestion that disappears sends focus to returnFocus', async () => {
    const { el, fixture } = await setup();
    const sugg = el.querySelector('#sugg') as HTMLButtonElement;
    sugg.focus();
    sugg.click();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.id).toBe('prompt');
  });

  it('has no axe violations', async () => {
    const { el, host, fixture } = await setup();
    host.thinking.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
