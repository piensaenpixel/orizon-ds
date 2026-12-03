import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporDropZonePrimitive } from '@opor/primitives/drop-zone';
import { OporIcon } from '@opor/ui/internal';

/**
 * DropZone: a dashed button to pick files or drop them on.
 *
 * - `label` says what to drop ("Drop an AWR report or click to pick one") and names the button; `hint` adds a second
 *   line (formats, size) that describes it.
 * - A click, Enter or Space opens the file picker, with `accept` and `isMultiple`: the keyboard uploads as dragging
 *   does. `(files)` gets the files picked or dropped (an array of File).
 * - While files are dragged over it, it takes the AI tint and says "Drop to add" to screen readers.
 * - `[hasPicker]="false"`: the click only emits `(pick)` (a demo that pretends a file was chosen).
 * - `[slot=icon]` replaces the upload icon. `disabled`: no click and no drop.
 *
 * ```html
 * <opor-drop-zone label="Drop an AWR report or click to pick one" hint="HTML or TXT, up to 20 MB" accept=".html,.txt" (files)="load($event)" />
 * ```
 */
@Component({
  selector: 'opor-drop-zone',
  exportAs: 'oporDropZone',
  imports: [OporIcon],
  hostDirectives: [
    {
      directive: OporDropZonePrimitive,
      inputs: ['label', 'hint', 'accept', 'isMultiple', 'disabled', 'hasPicker', 'describedBy'],
      outputs: ['files', 'pick'],
    },
  ],
  template: `
    <button type="button" class="zone" [disabled]="zone.disabled()" [attr.aria-describedby]="zone.ariaDescribedBy()" (click)="zone.open(file)">
      <span class="icon" data-opor-own aria-hidden="true">
        <ng-content select="[slot=icon]"><svg opor-icon name="upload"></svg></ng-content>
      </span>
      <span class="label">{{ zone.label() }}</span>
      @if (zone.hint()?.trim()) {
        <!-- Out of the name, read as the description -->
        <span class="hint" aria-hidden="true" [id]="zone.hintId">{{ zone.hint() }}</span>
      }
    </button>
    <input
      #file
      type="file"
      hidden
      tabindex="-1"
      aria-hidden="true"
      data-opor-own
      [attr.accept]="zone.accept() || null"
      [multiple]="zone.isMultiple()"
      (change)="zone.picked($event)"
    />
  `,
  styleUrl: './drop-zone.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-drop-zone' },
})
export class OporDropZone {
  protected readonly zone = inject(OporDropZonePrimitive);
}
