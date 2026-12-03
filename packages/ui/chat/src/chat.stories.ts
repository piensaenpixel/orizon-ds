import { signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporAiPrompt } from '@opor/ui/ai-prompt';
import { OporBadge } from '@opor/ui/badge';
import { OporChip } from '@opor/ui/chip';
import { OporChatLog } from './chat-log';
import { OporChatMessage } from './chat-message';

type Msg = { from: 'user' | 'assistant'; text: string; code?: string };

const meta: Meta<OporChatLog> = {
  title: 'Opor UI/Containers/Chat',
  component: OporChatLog,
  subcomponents: { OporChatMessage },
  decorators: [moduleMetadata({ imports: [OporChatLog, OporChatMessage, OporChip, OporBadge, OporAiPrompt] })],
  parameters: {
    docs: {
      description: {
        component:
          'ChatLog is the scrolling conversation: the messages sit in a `role="log"` named by `label`, so each new one is read once it arrives, and the log scrolls to it. `isThinking` adds the assistant’s dots. `[slot=suggestions]` goes after the log, not inside it; when the suggestion you used disappears, focus goes to `returnFocus` (the prompt). ChatMessage is one turn: the assistant at the start on the AI tint, the person at the end on grey, each read with who said it (`author` changes it). `code` adds code to copy (one line: CopyInline; several: CodeBlock); `[slot=tag]` puts a Badge above the text.',
      },
    },
  },
  render: () => {
    const messages = signal<Msg[]>([
      { from: 'assistant', text: 'Hi. I watch PRODDB01. Ask me about its performance.' },
      { from: 'user', text: 'How do I connect?' },
      { from: 'assistant', text: 'Use this connection string:', code: 'proddb01.example.com:1521/ORCL' },
    ]);
    const thinking = signal(false);
    const q = signal('');
    const suggestions = signal(['Why is BILLING_BATCH slow?', 'What changed yesterday?']);
    const ask = (text: string) => {
      messages.update((m) => [...m, { from: 'user', text }]);
      q.set('');
      suggestions.update((list) => list.filter((s) => s !== text));
      thinking.set(true);
      setTimeout(() => {
        thinking.set(false);
        messages.update((m) => [
          ...m,
          {
            from: 'assistant',
            text: 'Its plan changed on Nov 5. Run this to see both plans:',
            code: "SELECT plan_hash_value, elapsed_time\nFROM dba_hist_sqlstat\nWHERE sql_id = 'g0dq3zh1x8k2p'",
          },
        ]);
      }, 1200);
    };
    return {
      props: { messages, thinking, q, suggestions, ask },
      template: `
        <div style="display: flex; flex-direction: column; max-width: 480px; height: 420px">
          <opor-chat-log label="Conversation with Acme" [isThinking]="thinking()" [returnFocus]="prompt" style="flex: 1">
            @for (m of messages(); track $index) {
              <opor-chat-message [from]="m.from" [code]="m.code">{{ m.text }}</opor-chat-message>
            }
            @if (suggestions().length) {
              <div slot="suggestions" class="sb-row">
                @for (s of suggestions(); track s) {
                  <button opor-chip variant="action" (click)="ask(s)">{{ s }}</button>
                }
              </div>
            }
          </opor-chat-log>
          <opor-ai-prompt #prompt label="Ask Acme" placeholder="Ask about this database…" hasLiveLog [value]="q()" (valueChange)="q.set($event)" [loading]="thinking()" (send)="ask($event)" />
        </div>`,
    };
  },
};
export default meta;
type Story = StoryObj<OporChatLog>;

export const Conversation: Story = {};

export const Messages: Story = {
  name: 'ChatMessage',
  render: () => ({
    template: `
      <div class="sb-stack" style="max-width: 480px">
        <opor-chat-message from="user" style="justify-self: end">My nightly load failed.</opor-chat-message>
        <opor-chat-message author="Acme support" style="justify-self: start"><opor-badge slot="tag" tone="green">Support notified</opor-badge>We are looking at it and will write back here.</opor-chat-message>
        <opor-chat-message isThinking style="justify-self: start" />
      </div>`,
  }),
};
