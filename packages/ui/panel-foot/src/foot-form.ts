import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporFootFormPrimitive } from '@opor/primitives/panel-foot';
import { OporButton } from '@opor/ui/button';

/**
 * FootForm: a short form that opens in place in a footer ("Mark as expected" → a field with Save and Cancel), on a
 * native `<form>`. Name it with `aria-label`.
 *
 * - The fields go as content (a Field with an Input); Cancel and the submit button sit under them at the end.
 * - Once it opens, focus goes to its first field. Escape cancels without closing the panel around it.
 * - `(submitted)` runs on submit only while `isSubmittable` (the button is off otherwise); `submitLabel` names the
 *   button (default "Save"), `cancelLabel` the other one (default "Cancel"). `[isCancelable]="false"` drops Cancel.
 * - Put it in a PanelFoot with a `swapKey`, so focus lands in the right place when it opens and closes.
 *
 * ```html
 * <form opor-foot-form aria-label="Mark as expected" [isSubmittable]="!!reason()" (submitted)="save()" (cancelled)="close()">…</form>
 * ```
 */
@Component({
  selector: 'form[opor-foot-form]',
  exportAs: 'oporFootForm',
  imports: [OporButton],
  hostDirectives: [
    {
      directive: OporFootFormPrimitive,
      inputs: ['isSubmittable', 'isCancelable', 'submitLabel', 'cancelLabel'],
      outputs: ['submitted', 'cancelled'],
    },
  ],
  template: `
    <ng-content />
    <div class="actions" data-opor-own>
      @if (form.isCancelable()) {
        <button opor-button variant="ghost" [attr.lang]="form.cancelLang()" (click)="form.cancel()">{{ form.cancelName() }}</button>
      }
      <button opor-button variant="primary" type="submit" [attr.lang]="form.submitLang()" [disabled]="!form.isSubmittable()">{{ form.submitName() }}</button>
    </div>
  `,
  styleUrl: './foot-form.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-foot-form' },
})
export class OporFootForm {
  protected readonly form = inject(OporFootFormPrimitive);
}
