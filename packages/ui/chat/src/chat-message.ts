import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OporChatMessagePrimitive } from '@opor/primitives/chat';
import { OporCodeBlock } from '@opor/ui/code-block';
import { OporCopyInline } from '@opor/ui/copy-inline';

/**
 * ChatMessage: one turn of the conversation, inside a ChatLog.
 *
 * - `from="assistant"` (the default) sits at the start on the AI tint; `from="user"` at the end on grey.
 * - Each message starts with who said it, for screen readers only ("Assistant:", "You:"); `author` changes it
 *   ("Acme support").
 * - `[slot=tag]` goes above the text (a Badge: "Support notified"). The default slot is the text, and anything after it
 *   (actions, a clip).
 * - `code` adds code to copy under the text: one line is a CopyInline (a connection string), several lines a
 *   CodeBlock titled `codeTitle` (default "Code").
 * - `isThinking` shows the three dots and says "Thinking…" (ChatLog's `isThinking` does this for you).
 *
 * ```html
 * <opor-chat-message from="user">How do I connect?</opor-chat-message>
 * <opor-chat-message code="db01.example.com:1521/ORCL">Use this connection string:</opor-chat-message>
 * ```
 */
@Component({
  selector: 'opor-chat-message',
  exportAs: 'oporChatMessage',
  imports: [OporCodeBlock, OporCopyInline],
  hostDirectives: [{ directive: OporChatMessagePrimitive, inputs: ['from', 'author', 'isThinking'] }],
  template: `
    <span class="opor-visually-hidden" [attr.lang]="msg.whoLang()">{{ msg.who() }}: </span>
    @if (msg.isThinking()) {
      <span class="dots" data-opor-own>
        <span class="dot" aria-hidden="true"></span><span class="dot" aria-hidden="true"></span><span class="dot" aria-hidden="true"></span>
        <span class="opor-visually-hidden" [attr.lang]="msg.langAttribute()">{{ msg.messages().thinking }}</span>
      </span>
    } @else {
      <div class="tag"><ng-content select="[slot=tag]" /></div>
      <div class="text"><ng-content /></div>
      @if (code(); as c) {
        <div class="code" data-opor-own>
          @if (isMultiline()) {
            <opor-code-block [title]="shownCodeTitle()" [code]="c" />
          } @else {
            <opor-copy-inline [text]="c" [label]="msg.messages().copyCode" />
          }
        </div>
      }
    }
  `,
  styleUrl: './chat-message.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-chat-message' },
})
export class OporChatMessage {
  /** Code to copy under the text: one line is a CopyInline, several lines a CodeBlock. */
  readonly code = input<string | null | undefined>(undefined);
  /** The CodeBlock's title, for several lines of code. Default: "Code". */
  readonly codeTitle = input<string | null | undefined>(undefined);

  protected readonly msg = inject(OporChatMessagePrimitive);
  protected readonly isMultiline = computed(() => (this.code() ?? '').includes('\n'));
  protected readonly shownCodeTitle = computed(() => this.codeTitle()?.trim() || this.msg.messages().code);
}
