import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporChatLogPrimitive, OporChatMessagePrimitive, OporChatRegionPrimitive, OporChatSuggestionsPrimitive, type OporChatFrom } from './chat';

@Component({
  imports: [OporChatLogPrimitive, OporChatRegionPrimitive, OporChatSuggestionsPrimitive, OporChatMessagePrimitive],
  template: `
    <button id="prompt">Prompt</button>
    <div oporChatLogPrimitive class="chat" label="Conversation with Acme" [returnFocus]="prompt">
      <div oporChatRegion class="log">
        @for (m of messages(); track $index) {
          <div oporChatMessagePrimitive #msg="oporChatMessagePrimitive" [from]="m.from" [author]="m.author">
            <span class="who">{{ msg.who() }}</span>
          </div>
        }
      </div>
      <div oporChatSuggestions class="sugg">
        @if (hasSuggestion()) {
          <button id="sugg" (click)="hasSuggestion.set(false)">Why is it slow?</button>
        }
      </div>
    </div>
  `,
})
class Host {
  readonly hasSuggestion = signal(true);
  readonly messages = signal<{ from: OporChatFrom; author?: string }[]>([{ from: 'user' }, { from: 'assistant' }, { from: 'assistant', author: 'Acme support' }]);
  readonly prompt = () => document.getElementById('prompt');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el };
}

describe('Chat primitives', () => {
  afterEach(() => document.body.replaceChildren());

  it('the log is a polite role="log" named by the label; the scroller has no role while it is not a Tab stop', async () => {
    const { el } = await setup();
    const log = el.querySelector('.log') as HTMLElement;
    expect(log.getAttribute('role')).toBe('log');
    expect(log.getAttribute('aria-live')).toBe('polite');
    expect(log.getAttribute('aria-label')).toBe('Conversation with Acme');
    const chat = el.querySelector('.chat') as HTMLElement;
    expect(chat.getAttribute('role')).toBeNull();
    expect(chat.getAttribute('tabindex')).toBeNull();
    expect(chat.getAttribute('aria-label')).toBeNull();
  });

  it('each message says who said it, in the language of OporI18n; author replaces it', async () => {
    const { el, fixture } = await setup();
    const who = () => Array.from(el.querySelectorAll('.who')).map((n) => n.textContent);
    expect(who()).toEqual(['You', 'Assistant', 'Acme support']);
    expect(el.querySelector('[oporChatMessagePrimitive]')?.getAttribute('data-from')).toBe('user');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(who()).toEqual(['Tú', 'Asistente', 'Acme support']);
  });

  it('a new message scrolls the log to the end', async () => {
    const { el, fixture, host } = await setup();
    const chat = el.querySelector('.chat') as HTMLElement;
    const scrollTo = jest.fn();
    chat.scrollTo = scrollTo as unknown as typeof chat.scrollTo;
    host.messages.update((m) => [...m, { from: 'user' }]);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(scrollTo).toHaveBeenCalled();
  });

  it('only follows while at the end: scrolled up to read, new content leaves it where it is', async () => {
    const { el, fixture, host } = await setup();
    const chat = el.querySelector('.chat') as HTMLElement;
    const scrollTo = jest.fn();
    chat.scrollTo = scrollTo as unknown as typeof chat.scrollTo;
    const box = (top: number) => {
      Object.defineProperty(chat, 'scrollHeight', { configurable: true, value: 1000 });
      Object.defineProperty(chat, 'clientHeight', { configurable: true, value: 200 });
      chat.scrollTop = top;
      chat.dispatchEvent(new Event('scroll'));
    };
    box(800);
    box(300);
    host.messages.update((m) => [...m, { from: 'assistant' }]);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(scrollTo).not.toHaveBeenCalled();
    box(790);
    // Text that grows inside a message (streaming) counts too
    (el.querySelector('.who') as HTMLElement).textContent = 'You, writing more';
    await new Promise((r) => setTimeout(r));
    expect(scrollTo).toHaveBeenCalled();
  });

  it('focus that leaves a suggestion for the page is forgotten: a later change never moves focus', async () => {
    const { el, fixture, host } = await setup();
    const sugg = el.querySelector('#sugg') as HTMLButtonElement;
    sugg.focus();
    sugg.blur();
    await Promise.resolve();
    expect(document.activeElement).toBe(document.body);
    host.hasSuggestion.set(false);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(document.body);
  });

  it('a used suggestion that disappears sends focus to returnFocus', async () => {
    const { el, fixture } = await setup();
    const sugg = el.querySelector('#sugg') as HTMLButtonElement;
    sugg.focus();
    expect(document.activeElement).toBe(sugg);
    sugg.click();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.id).toBe('prompt');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
