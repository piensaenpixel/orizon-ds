import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, effect, forwardRef, inject, input, output, signal, untracked } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';
import {
  OPOR_FIELD_CONTROL,
  OporAnnouncer,
  type OporFieldControl,
  oporFocus,
  oporId,
  oporIdList,
  oporOptionalBoolean,
  oporOptionalNumber,
  oporTwoWay,
} from '@opor/primitives/core';
import { OPOR_BUTTON_MESSAGES } from '@opor/primitives/button';
import { oporFieldControl } from '@opor/primitives/field';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_AI_PROMPT_MESSAGES } from './messages';

/**
 * Headless prompt: a text field and its send button in one box (ask the agent, a chat input, a SQL_ID). No template,
 * no styles: put it on the host of the component that draws them, and mark the text field with
 * `data-opor-prompt-field`.
 *
 * - A form control: `[(value)]`, `formControlName` or `ngModel` (a string), as a ControlValueAccessor.
 * - A field control (`OPOR_FIELD_CONTROL`, labelled with `<label for>` on `controlId()`): a Field names and describes
 *   it. Outside one, `label` (aria-label) or `labelledBy` (ids). The UI binds `controlId()`, `ariaLabel()`,
 *   `ariaLabelledBy()`, `ariaDescribedBy()`, `isMarkedInvalid()` and `ariaRequired()` on the text field.
 * - `rows` makes it several lines: Enter sends, Shift+Enter is a new line. One line: Enter sends.
 * - `(send)` gives the text, from Enter or the button, only when it has text (`isSubmittable` overrides that check)
 *   and is not `loading` or disabled.
 * - `loading` while the answer comes: sending is blocked and focus stays in the field. `disabled` turns it off.
 *   The prompt announces "Working…" and "Done" itself (`OporAnnouncer`), so its send button takes `isSilent`.
 *   `hasLiveLog` leaves both out when the answer appears in a live log (ChatLog), which already says it.
 * - `hint` describes the field (`hintId`); `error` says what is wrong (`errorId`) and marks it invalid. An error that
 *   appears or changes after the first render is announced, and so is the error left after every send that fails
 *   (loading ends, or the page answers the send at once), even with the same text. The error wins: "Done" is not said.
 */
@Directive({
  selector: '[oporAiPromptPrimitive]',
  exportAs: 'oporAiPromptPrimitive',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OporAiPromptPrimitive), multi: true },
    { provide: OPOR_FIELD_CONTROL, useExisting: forwardRef(() => OporAiPromptPrimitive) },
  ],
  host: {
    // The name and the description go on the text field: keep them off the host
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '[attr.id]': 'null',
    '[attr.data-loading]': 'loading() ? "" : null',
    '[attr.data-disabled]': 'isInactive() ? "" : null',
  },
})
export class OporAiPromptPrimitive implements ControlValueAccessor, OporFieldControl {
  readonly value = input('');
  /** Only the person emits it (typing); a value bound to `value` or written by a form does not. */
  readonly valueChange = output<string>();
  /** Names the field when nothing labels it by id (no Field label, no `labelledBy`). */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it (a visible heading). */
  readonly labelledBy = input<string | null | undefined>(undefined);
  readonly id = input<string | undefined>(undefined);
  /** More ids for aria-describedby, besides the Field's error and hint and its own. */
  readonly describedBy = input<string | null | undefined>(undefined);
  /** Marks it invalid outside a Field, or on top of the Field's error. */
  readonly isInvalid = input(false, { transform: booleanAttribute });
  /** Sets aria-required (the form does the checking). */
  readonly isRequired = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The answer is on its way: sending is blocked, the field keeps focus. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Several lines (a textarea) when above 0: Shift+Enter is then a new line. */
  readonly rows = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  /** Whether it can send. Default: when the field has text. */
  readonly isSubmittable = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  /** Describes the field (a short tip: "Shift+Enter for a new line"). */
  readonly hint = input<string | null | undefined>(undefined);
  /** What is wrong; any text marks the field invalid. */
  readonly error = input<string | null | undefined>(undefined);
  /** The answer appears in a live log (ChatLog) that says it: no "Working…" or "Done". Errors are still said. */
  readonly hasLiveLog = input(false, { transform: booleanAttribute });
  /** The text, from Enter or the button. */
  readonly send = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly i18n = inject(OporI18n);
  private readonly announcer = inject(OporAnnouncer);
  private readonly uid = oporId('opor-ai-prompt');
  readonly hintId = `${this.uid}-hint`;
  readonly errorId = `${this.uid}-error`;

  private readonly text = oporTwoWay(this.value, this.valueChange);
  /** The text on screen: the bound value, the form's, or what the person typed. */
  readonly current = computed(() => this.text.value() ?? '');
  private readonly formDisabled = signal(false);
  /** Disabled by its input or by the form. */
  readonly isInactive = computed(() => this.disabled() || this.formDisabled());
  readonly isMultiline = computed(() => (this.rows() ?? 0) > 0);
  /** It has something to send (or `isSubmittable` says so). */
  readonly hasText = computed(() => this.isSubmittable() ?? !!this.current().trim());
  /** Enter or the button would send now. */
  readonly canSend = computed(() => this.hasText() && !this.loading() && !this.isInactive());
  /** The prompt strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_AI_PROMPT_MESSAGES]);
  readonly langAttribute = this.i18n.langAttribute;

  private readonly fc = oporFieldControl({
    prefix: 'opor-ai-prompt',
    labelling: 'for',
    name: 'An AiPrompt',
    id: this.id,
    describedBy: this.describedBy,
    isInvalid: () => this.isInvalid() || !!this.error(),
    isRequired: this.isRequired,
    label: this.label,
    labelledBy: this.labelledBy,
  });
  /** The Field around it, if any. */
  readonly field = this.fc.field;
  readonly controlId = this.fc.controlId;
  readonly fieldLabelling = this.fc.fieldLabelling;
  readonly ariaLabel = this.fc.ariaLabel;
  readonly ariaLabelledBy = this.fc.ariaLabelledBy;
  readonly ariaRequired = this.fc.ariaRequired;
  readonly isMarkedInvalid = this.fc.isMarkedInvalid;
  /** Its own `describedBy`, the Field's error and hint, then its own error and hint. */
  readonly ariaDescribedBy = computed(() =>
    oporIdList(this.fc.ariaDescribedBy(), this.error()?.trim() && this.errorId, this.hint()?.trim() && this.hintId),
  );

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /** How many times it has sent: a send that fails at once (an error the page sets) is said again. */
  private readonly sends = signal(0);

  constructor() {
    // What is said: "Working…" when loading starts; when it ends, the error if there is one, else "Done". An error that
    // appears or changes later, or that is still there after a send, is said too. Nothing on the first render.
    const rendered = signal(false);
    afterNextRender(() => rendered.set(true));
    let wasLoading = false;
    let lastError = '';
    let lastSends = 0;
    effect(() => {
      const error = this.error()?.trim() ?? '';
      const loading = this.loading();
      const sends = this.sends();
      const isRendered = rendered();
      untracked(() => {
        const ended = wasLoading && !loading;
        const started = loading && !wasLoading;
        const resent = sends !== lastSends;
        const errorChanged = error !== lastError;
        wasLoading = loading;
        lastError = error;
        lastSends = sends;
        if (!isRendered) return;
        const lang = this.i18n.langAttribute();
        const status = this.i18n.messages()[OPOR_BUTTON_MESSAGES];
        if (started && !this.hasLiveLog()) this.announcer.announce(status.loading, lang, this.host);
        if (error && (errorChanged || ended || (resent && !loading))) this.announcer.announce(error, null, this.host);
        else if (ended && !this.hasLiveLog()) this.announcer.announce(status.done, lang, this.host);
      });
    });
  }

  /** Moves focus to the text field (a click on a Field's label, or the page after sending). */
  focus(): void {
    const field = this.host.querySelector<HTMLElement>('[data-opor-prompt-field]');
    if (field) oporFocus(field);
  }

  /** In the field's (input): the person typed. Updates the value, emits valueChange and tells the form. */
  typed(value: string): void {
    if (this.text.set(value)) this.onChange(value);
  }

  /** In the field's (blur): the form marks it touched. */
  blurred(): void {
    this.onTouched();
  }

  /** Sends the text when it can (the button). */
  submit(): void {
    if (!this.canSend()) return;
    this.send.emit(this.current());
    this.sends.update((n) => n + 1);
  }

  /** In the field's (keydown): Enter sends; in several lines, Shift+Enter is a new line. */
  keydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.key !== 'Enter' || event.isComposing || (this.isMultiline() && event.shiftKey)) return;
    event.preventDefault();
    this.submit();
  }

  writeValue(value: string | null): void {
    this.text.write(value ?? '');
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
