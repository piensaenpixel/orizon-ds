import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { OporResultSwapPrimitive } from '@opor/primitives/panel-foot';

/**
 * ResultSwap: wraps a control that its result replaces ("Create ticket" → "Ticket DBA-1287 created").
 *
 * - `swapKey` changes with each state ('idle' → 'sent'). When it changes while focus was on the old control, focus
 *   moves to the first control of the new content, else to the wrapper, instead of falling to the page.
 * - `announce` is said each time the key changes (through the library's live region), never on the first render.
 *
 * ```html
 * <opor-result-swap [swapKey]="state()" [announce]="state() === 'sent' ? 'Ticket DBA-1287 created' : undefined">…</opor-result-swap>
 * ```
 */
@Component({
  selector: 'opor-result-swap',
  exportAs: 'oporResultSwap',
  hostDirectives: [{ directive: OporResultSwapPrimitive, inputs: ['swapKey', 'announce'] }],
  template: '<ng-content />',
  styleUrl: './result-swap.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-result-swap' },
})
export class OporResultSwap {}
