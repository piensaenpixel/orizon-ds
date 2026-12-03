import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { OporAiPromptPrimitive } from '@opor/primitives/ai-prompt';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OporButton } from '@opor/ui/button';
import { OporIcon } from '@opor/ui/internal';
import { OporTooltip } from '@opor/ui/tooltip';

/** `ai` (the default): the AI edge and the sparkles icon, to ask the agent. `default`: a plain box (SQL, a SQL_ID). */
export type OporAiPromptVariant = 'ai' | 'default';
/** `md` (the default) or `sm`, dense. */
export type OporAiPromptSize = 'sm' | 'md';
/** `icon`: a round button with an arrow, named by `submitLabel`. `text`: a primary Button that shows `submitLabel`. */
export type OporAiPromptSubmitVariant = 'icon' | 'text';

/**
 * AiPrompt: a text field and its send button in one box: ask the agent, write a SQL_ID, a chat input.
 *
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. `(send)` gives the text, from Enter or the button.
 * - Name it with a Field (`opor-field label="…"`), or `label`, or `labelledBy` (the id of a visible heading).
 *   `placeholder` is only a hint of what to type.
 * - One line by default (Enter sends). `rows` makes it a textarea (Enter sends, Shift+Enter is a new line) with `hint`
 *   under it at the start and the button at the end; on one line `hint` is read, not shown.
 * - `variant="ai"` (the default) draws the AI edge and the sparkles icon; `variant="default"` is for input that is not
 *   for the agent. `[slot=icon-start]` replaces the icon. `isMono` writes in mono; `size="sm"` is dense.
 * - The button is off while the field is empty (`isSubmittable` overrides that check). It is a round icon button named
 *   `submitLabel` (default "Send"); `submitVariant="text"` makes it a primary Button with that text;
 *   `[hasSubmit]="false"` removes it (Enter still sends).
 * - `loading` while the answer comes: a spinner, sending is blocked, the field keeps focus, and the prompt says
 *   "Working…" and "Done". `hasLiveLog` leaves those out when the answer appears in a ChatLog, which says it.
 *   `disabled` turns everything off.
 * - `error` says what is wrong under the box; the field is marked invalid and described by it. An error that appears
 *   later, or is left after a send that fails (even with the same text), is announced, instead of "Done".
 * - `[slot=header]` goes above the field (a mode switch on several lines), `[slot=start]` before it (a Segmented).
 *
 * ```html
 * <opor-ai-prompt label="Ask Acme" placeholder="Ask about this database…" [(value)]="q" [loading]="busy()" (send)="ask($event)" />
 * ```
 */
@Component({
  selector: 'opor-ai-prompt',
  exportAs: 'oporAiPrompt',
  imports: [NgTemplateOutlet, OporButton, OporButtonPrimitive, OporIcon, OporTooltip],
  hostDirectives: [
    {
      directive: OporAiPromptPrimitive,
      inputs: ['value', 'label', 'labelledBy', 'id', 'describedBy', 'isInvalid', 'isRequired', 'disabled', 'loading', 'rows', 'isSubmittable', 'hint', 'error', 'hasLiveLog'],
      outputs: ['valueChange', 'send'],
    },
  ],
  template: `
    <div class="box">
      <div class="header"><ng-content select="[slot=header]" /></div>
      <div class="line">
        <div class="start"><ng-content select="[slot=start]" /></div>
        <span class="icon" data-opor-own aria-hidden="true">
          <ng-content select="[slot=icon-start]">
            @if (variant() === 'ai') {
              <svg opor-icon name="sparkles"></svg>
            }
          </ng-content>
        </span>
        @if (prompt.isMultiline()) {
          <textarea
            class="field"
            data-opor-prompt-field
            [rows]="prompt.rows()"
            [id]="prompt.controlId()"
            [value]="prompt.current()"
            [attr.placeholder]="placeholder() || null"
            [attr.aria-label]="prompt.ariaLabel()"
            [attr.aria-labelledby]="prompt.ariaLabelledBy()"
            [attr.aria-describedby]="prompt.ariaDescribedBy()"
            [attr.aria-invalid]="prompt.isMarkedInvalid() ? 'true' : null"
            [attr.aria-required]="prompt.ariaRequired()"
            [disabled]="prompt.isInactive()"
            (input)="prompt.typed($any($event.target).value)"
            (keydown)="prompt.keydown($event)"
            (blur)="prompt.blurred()"
          ></textarea>
        } @else {
          <input
            class="field"
            type="text"
            data-opor-prompt-field
            [id]="prompt.controlId()"
            [value]="prompt.current()"
            [attr.placeholder]="placeholder() || null"
            [attr.aria-label]="prompt.ariaLabel()"
            [attr.aria-labelledby]="prompt.ariaLabelledBy()"
            [attr.aria-describedby]="prompt.ariaDescribedBy()"
            [attr.aria-invalid]="prompt.isMarkedInvalid() ? 'true' : null"
            [attr.aria-required]="prompt.ariaRequired()"
            [disabled]="prompt.isInactive()"
            (input)="prompt.typed($any($event.target).value)"
            (keydown)="prompt.keydown($event)"
            (blur)="prompt.blurred()"
          />
          <ng-container *ngTemplateOutlet="submit" />
        }
      </div>
      @if (prompt.isMultiline()) {
        <div class="foot">
          <span class="hint" [id]="prompt.hintId">{{ prompt.hint() }}</span>
          <ng-container *ngTemplateOutlet="submit" />
        </div>
      } @else if (prompt.hint()) {
        <span class="opor-visually-hidden" [id]="prompt.hintId">{{ prompt.hint() }}</span>
      }
    </div>
    @if (prompt.error()?.trim()) {
      <span class="message" [id]="prompt.errorId"><svg opor-icon name="alert-circle"></svg>{{ prompt.error() }}</span>
    }

    <ng-template #submit>
      @if (hasSubmit()) {
        @if (submitVariant() === 'text') {
          <button
            opor-button
            variant="primary"
            size="sm"
            data-opor-own
            isSilent
            [attr.lang]="submitLang()"
            [disabled]="isSubmitOff()"
            [loading]="prompt.loading()"
            (click)="prompt.submit()"
          >
            {{ submitName() }}
          </button>
        } @else {
          <button
            class="send"
            oporButtonPrimitive
            data-opor-own
            isSilent
            [disabled]="isSubmitOff()"
            [loading]="prompt.loading()"
            [attr.aria-label]="submitName()"
            [attr.lang]="submitLang()"
            [oporTooltip]="submitName()"
            oporTooltipVariant="label"
            (click)="prompt.submit()"
          >
            @if (prompt.loading()) {
              <svg opor-icon name="loader" class="spinner"></svg>
            } @else {
              <svg opor-icon name="arrow-up"></svg>
            }
          </button>
        }
      }
    </ng-template>
  `,
  styleUrl: './ai-prompt.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-ai-prompt',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-multiline]': 'prompt.isMultiline() ? "" : null',
    '[attr.data-mono]': 'isMono() ? "" : null',
  },
})
export class OporAiPrompt {
  readonly variant = input<OporAiPromptVariant>('ai');
  readonly size = input<OporAiPromptSize>('md');
  /** A hint of what to type ("Ask about this database…"). Not a name. */
  readonly placeholder = input<string | null | undefined>(undefined);
  /** Monospace text: SQL, identifiers. */
  readonly isMono = input(false, { transform: booleanAttribute });
  /** The send button's name (and text with `submitVariant="text"`). Default: "Send". */
  readonly submitLabel = input<string | null | undefined>(undefined);
  readonly submitVariant = input<OporAiPromptSubmitVariant>('icon');
  /** Shows the send button (default). Without it Enter still sends: the page sends from elsewhere. */
  readonly hasSubmit = input(true, { transform: booleanAttribute });

  protected readonly prompt = inject(OporAiPromptPrimitive);
  protected readonly submitName = computed(() => this.submitLabel()?.trim() || this.prompt.messages().send);
  /** `lang` for the library's "Send", when it differs from the page's. */
  protected readonly submitLang = computed(() => (this.submitLabel()?.trim() ? null : this.prompt.langAttribute()));
  /**
   * Off while the prompt is disabled or the field is empty. Not while loading: the button keeps focus and ignores
   * clicks (aria-disabled), even when the page has already cleared the field.
   */
  protected readonly isSubmitOff = computed(() => this.prompt.isInactive() || (!this.prompt.hasText() && !this.prompt.loading()));

  /** Moves focus to the text field. */
  focus(): void {
    this.prompt.focus();
  }
}
