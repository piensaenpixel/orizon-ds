import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { OporInlineEditPrimitive } from '@opor/primitives/inline-edit';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporInput } from '@opor/ui/input';
import { OporIcon } from '@opor/ui/internal';

/**
 * InlineEdit: a name you rename in place (a dashboard, a workflow). It is not a form control: it renames a heading.
 *
 * - Reading: the name (a heading with `level`, 1 to 6 or `auto` for the surface's level; else plain text) and a Rename
 *   button after it, outside the heading. A click on the name opens the field too.
 * - Editing: the heading holds an `input[opor-input] variant="bare"` named by `label` (required) with the name
 *   selected. Enter saves and Escape cancels, and both put focus back on the Rename button; leaving the field saves
 *   too. `(save)` gives the new name, trimmed, only when it changed.
 * - An empty name is refused: Enter says why under the field (announced); `validate` can refuse others; a blur puts
 *   the old name back and says so.
 * - `isReadOnly` shows only the name. `editLabel` names the Rename button (default "Rename: {label}"). The name takes
 *   the host's font, so size it on the host; `isMono` writes it in mono. A long name wraps, never cut.
 *
 * ```html
 * <opor-inline-edit label="Dashboard name" level="auto" [value]="name()" (save)="rename($event)" />
 * ```
 */
@Component({
  selector: 'opor-inline-edit',
  exportAs: 'oporInlineEdit',
  imports: [NgTemplateOutlet, OporIconButton, OporInput, OporIcon],
  hostDirectives: [
    {
      directive: OporInlineEditPrimitive,
      inputs: ['value', 'label', 'level', 'editLabel', 'validate', 'isReadOnly'],
      outputs: ['save'],
    },
  ],
  template: `
    <ng-template #content>
      @if (edit.isEditing()) {
        <input
          opor-input
          variant="bare"
          class="field"
          data-opor-inline-field
          [id]="edit.fieldId"
          [value]="edit.draft()"
          [isInvalid]="!!edit.error()"
          [describedBy]="edit.error() ? edit.errorId : undefined"
          [attr.placeholder]="placeholder() || null"
          [style.width.ch]="width()"
          (input)="edit.type($any($event.target).value)"
          (keydown)="edit.keydown($event)"
          (blur)="edit.blur()"
        />
      } @else {
        <!-- The Rename button after it is the keyboard way in; a click on the name is a shortcut for the pointer -->
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
        <span class="text" (click)="edit.start()">{{ edit.value() }}</span>
      }
    </ng-template>
    @if (edit.isEditing()) {
      <label class="opor-visually-hidden" [for]="edit.fieldId">{{ edit.label() }}</label>
    }
    @switch (edit.headingLevel()) {
      @case (1) { <h1 class="name"><ng-container [ngTemplateOutlet]="content" /></h1> }
      @case (2) { <h2 class="name"><ng-container [ngTemplateOutlet]="content" /></h2> }
      @case (3) { <h3 class="name"><ng-container [ngTemplateOutlet]="content" /></h3> }
      @case (4) { <h4 class="name"><ng-container [ngTemplateOutlet]="content" /></h4> }
      @case (5) { <h5 class="name"><ng-container [ngTemplateOutlet]="content" /></h5> }
      @case (6) { <h6 class="name"><ng-container [ngTemplateOutlet]="content" /></h6> }
      @default { <span class="name"><ng-container [ngTemplateOutlet]="content" /></span> }
    }
    @if (edit.error(); as error) {
      <span class="error" data-opor-own [id]="edit.errorId" [attr.lang]="edit.isOwnError() ? edit.langAttribute() : null">
        <svg class="error-icon" opor-icon name="alert-circle"></svg>
        {{ error }}
      </span>
    }
    @if (!edit.isReadOnly() && !edit.isEditing()) {
      <button opor-icon-button class="rename" size="sm" data-opor-own data-opor-inline-rename [label]="edit.renameLabel()" (click)="edit.start()">
        <svg slot="icon" opor-icon name="pencil"></svg>
      </button>
    }
  `,
  styleUrl: './inline-edit.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-inline-edit',
    '[attr.data-editing]': 'edit.isEditing() ? "" : null',
    '[attr.data-mono]': 'isMono() ? "" : null',
    '[attr.data-opor-label]': 'edit.label()',
  },
})
export class OporInlineEdit {
  /** Shown in the empty field. */
  readonly placeholder = input<string | null | undefined>(undefined);
  /** The name in mono (an identifier). */
  readonly isMono = input(false, { transform: booleanAttribute });

  protected readonly edit = inject(OporInlineEditPrimitive);
  // The field grows with the text, at least 8 characters wide
  protected readonly width = computed(() => Math.max(this.edit.draft()?.length ?? 0, 8) + 2);
}
