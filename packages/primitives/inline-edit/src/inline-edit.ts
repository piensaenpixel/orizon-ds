import { Directive, ElementRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal, untracked } from '@angular/core';
import {
  OPOR_SECTION_LEVEL,
  OporAnnouncer,
  oporClampLevel,
  oporDevWarn,
  oporFormat,
  oporId,
  oporOptionalNumber,
} from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_INLINE_EDIT_MESSAGES } from './messages';

/** The heading the name is: 1 to 6, or `auto` (the level of the surface around it: h3 in a Modal). */
export type OporInlineEditLevel = 1 | 2 | 3 | 4 | 5 | 6 | 'auto';

/** Returns a message that refuses a name, or nothing to accept it. An empty name is always refused. */
export type OporInlineEditValidate = (value: string) => string | null | undefined;

/**
 * Headless rename in place: no template, no styles. It holds the draft, the error and the focus of a name that is
 * read as text and edited in a field. It is not a form control: it renames a heading (a dashboard, a workflow).
 *
 * - `start()` opens the field with the current `value`; the UI renders the field while `isEditing()` and marks it
 *   `data-opor-inline-field`, and the Rename button `data-opor-inline-rename`.
 * - In the field (`keydown`): Enter saves, Escape cancels; both put focus back on the Rename button. `blur()` (focus
 *   leaving the field) saves too. `(save)` gives the new name, trimmed, only when it changed.
 * - An empty name is refused (`validate` can refuse others): Enter shows the error (`error()`, announced, with
 *   `errorId` for aria-describedby) and keeps the field open; a blur puts the old name back and announces the
 *   refusal and the name kept.
 * - `level`: the heading the name is (1 to 6, or `auto` for the surface's level); left out, it is plain text.
 * - `renameLabel()` names the Rename button: `editLabel`, else "Rename: {label}". `label` (required) names the field.
 *
 * ```html
 * <div oporInlineEditPrimitive #edit="oporInlineEditPrimitive" label="Dashboard name" [value]="name()" (save)="name.set($event)">…</div>
 * ```
 */
@Directive({
  selector: '[oporInlineEditPrimitive]',
  exportAs: 'oporInlineEditPrimitive',
})
export class OporInlineEditPrimitive {
  /** The name shown. */
  readonly value = input<string | null | undefined>('');
  /** Names the field ("Dashboard name"). */
  readonly label = input.required<string>();
  /** The heading the name is: 1 to 6, or `auto` (the surface's level). Left out, plain text. */
  readonly level = input<OporInlineEditLevel | undefined, unknown>(undefined, {
    transform: (value: unknown): OporInlineEditLevel | undefined => (value === 'auto' ? 'auto' : (oporOptionalNumber(value) as OporInlineEditLevel | undefined)),
  });
  /** Names the Rename button. Default: "Rename: {label}". */
  readonly editLabel = input<string | null | undefined>(undefined);
  /** Refuses a name with a message. An empty name is always refused. */
  readonly validate = input<OporInlineEditValidate | null | undefined>(undefined);
  /** Shows only the text: no Rename button, no field. */
  readonly isReadOnly = input(false, { transform: booleanAttribute });
  /** The new name, trimmed; only when it changed. */
  readonly save = output<string>();

  private readonly i18n = inject(OporI18n);
  private readonly announcer = inject(OporAnnouncer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly surface = inject(OPOR_SECTION_LEVEL, { optional: true });
  protected readonly messages = computed(() => this.i18n.messages()[OPOR_INLINE_EDIT_MESSAGES]);
  /** `lang` for the library's own text (the Rename name, the empty-name error), when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** The id of the field. */
  readonly fieldId = oporId('opor-inline-edit-field');
  /** The id of the error, for the field's aria-describedby. */
  readonly errorId = oporId('opor-inline-edit-error');

  private readonly draftState = signal<string | null>(null);
  private readonly errorState = signal<string | null>(null);
  private readonly ownErrorState = signal(false);
  /** The text in the field while editing, else null. */
  readonly draft = this.draftState.asReadonly();
  /** Why the name was refused, while the field is open. */
  readonly error = this.errorState.asReadonly();
  /** Whether the error is the library's own text (so it takes `langAttribute`). */
  readonly isOwnError = this.ownErrorState.asReadonly();
  readonly isEditing = computed(() => this.draftState() !== null);
  /** The heading level (1 to 6), or null for plain text. */
  readonly headingLevel = computed<number | null>(() => {
    const level = this.level();
    if (level === undefined || Number.isNaN(level)) return null;
    if (level === 'auto') return oporClampLevel(this.surface?.level() ?? 2);
    return Math.min(6, Math.max(1, Math.round(Number(level))));
  });
  readonly renameLabel = computed(() => this.editLabel() || oporFormat(this.messages().rename, { label: this.label() }));

  /** Where focus goes after the next render: the field (just opened) or the Rename button (closed with a key). */
  private focusNext: 'field' | 'rename' | null = null;

  constructor() {
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('An InlineEdit needs a label that names its field ("Dashboard name").', this.host);
    });
    afterRenderEffect(() => {
      this.isEditing();
      untracked(() => {
        const target = this.focusNext;
        if (!target) return;
        const el = this.host.querySelector<HTMLElement>(target === 'field' ? '[data-opor-inline-field]' : '[data-opor-inline-rename]');
        if (!el) return;
        this.focusNext = null;
        el.focus();
        if (target === 'field') (el as HTMLInputElement).select?.();
      });
    });
  }

  /** Opens the field with the current name, selected. */
  start(): void {
    if (this.isReadOnly() || this.isEditing()) return;
    this.errorState.set(null);
    this.focusNext = 'field';
    this.draftState.set(this.value() ?? '');
  }

  /** The person typed in the field. */
  type(value: string): void {
    this.draftState.set(value);
    if (this.errorState()) this.errorState.set(null);
  }

  /** In the field: Enter saves, Escape cancels; both put focus back on Rename. */
  keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      this.commit(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  /** Focus left the field: save, or put the old name back when it is refused. */
  blur(): void {
    this.commit(false);
  }

  /** Closes the field without saving. */
  cancel(): void {
    this.close(true);
  }

  private commit(fromKey: boolean): void {
    const draft = this.draftState();
    if (draft === null) return;
    const value = draft.trim();
    const own = value ? null : oporFormat(this.messages().empty, { label: this.label() || 'Name' });
    const refused = this.validate()?.(value) || own;
    if (refused) {
      const isOwn = !!own && refused === own;
      this.announcer.announce(refused, isOwn ? this.langAttribute() : null, this.host);
      if (!fromKey) {
        // A blur puts the old name back: say so, or the refused name just vanishes
        this.announcer.announce(oporFormat(this.messages().kept, { value: this.value() ?? '' }), this.langAttribute(), this.host);
        return this.close(false);
      }
      this.ownErrorState.set(isOwn);
      this.errorState.set(refused);
      return;
    }
    if (value !== (this.value() ?? '')) this.save.emit(value);
    this.close(fromKey);
  }

  private close(refocus: boolean): void {
    this.focusNext = refocus ? 'rename' : null;
    this.errorState.set(null);
    this.draftState.set(null);
  }
}
