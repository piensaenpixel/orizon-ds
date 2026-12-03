import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporChatLogPrimitive, OporChatRegionPrimitive, OporChatSuggestionsPrimitive } from '@opor/primitives/chat';
import { OporChatMessage } from './chat-message';

/**
 * ChatLog: the scrolling conversation. The element itself scrolls: give it a height or `flex: 1`.
 *
 * - The messages (ChatMessage, as content) sit in a `role="log"` named by `label` (required; or `labelledBy`, the id
 *   of a visible heading), so each new message is read once it arrives. The log follows the newest message (added
 *   or streaming) while it is at the end; scrolled up to read, it stays put.
 * - `isThinking` adds the assistant's dots at the end of the log.
 * - `[slot=suggestions]` (Chips to ask something) goes after the log, outside it, so it is not read as part of the
 *   conversation. `returnFocus` (an element, or a function that returns one): where focus goes when the suggestion
 *   you used disappears, usually the prompt.
 * - When it scrolls and holds nothing focusable it takes a Tab stop, so the keyboard can scroll it (the name then
 *   moves from the log to the scroller: one name at a time).
 * - The prompt that feeds it takes `hasLiveLog` (`<opor-ai-prompt hasLiveLog>`): the log says the answer and its
 *   dots read "Thinking…", so the prompt does not also announce "Working…" and "Done".
 * - In a SidePanel, pass `isFlush` to the panel: the log fills the body and is its only scroll container.
 *
 * ```html
 * <opor-chat-log label="Conversation with Acme" [isThinking]="thinking()" [returnFocus]="prompt">
 *   <opor-chat-message from="user">How do I connect?</opor-chat-message>
 * </opor-chat-log>
 * ```
 */
@Component({
  selector: 'opor-chat-log',
  exportAs: 'oporChatLog',
  imports: [OporChatMessage, OporChatRegionPrimitive, OporChatSuggestionsPrimitive],
  hostDirectives: [{ directive: OporChatLogPrimitive, inputs: ['label', 'labelledBy', 'isThinking', 'returnFocus'] }],
  template: `
    <div class="log" oporChatRegion>
      <ng-content />
      @if (chat.isThinking()) {
        <opor-chat-message isThinking data-opor-own />
      }
    </div>
    <div class="suggestions" oporChatSuggestions><ng-content select="[slot=suggestions]" /></div>
  `,
  styleUrl: './chat-log.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-chat-log' },
})
export class OporChatLog {
  protected readonly chat = inject(OporChatLogPrimitive);
}
