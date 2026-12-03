import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { OporResultSwapPrimitive } from '@opor/primitives/panel-foot';

/**
 * PanelFoot: the footer row of a surface (a Modal or SidePanel `[slot=footer]`, the footer of a Card or a wizard):
 * `[slot=start]` at the start (a status, a step count, a quiet action), `[slot=actions]` at the end; or any other
 * content (a FootForm). It draws no line or background: the surface does. It fills the footer's width.
 *
 * - With `swapKey` it is a ResultSwap: when its content is replaced (the actions become a form, a decision becomes
 *   its result), focus moves to the new content instead of falling to the page, and `announce` is said.
 * - Angular sends an `@if` block to a named slot only when the block has a single root element: give the start and
 *   the actions their own `@if`.
 *
 * ```html
 * <opor-panel-foot slot="footer">
 *   <span slot="start">Step 2 of 4</span>
 *   <button opor-button slot="actions" variant="primary">Next</button>
 * </opor-panel-foot>
 * ```
 */
@Component({
  selector: 'opor-panel-foot',
  exportAs: 'oporPanelFoot',
  hostDirectives: [{ directive: OporResultSwapPrimitive, inputs: ['swapKey', 'announce'] }],
  template: `
    <ng-content select="[slot=start]" />
    <div class="actions"><ng-content select="[slot=actions]" /></div>
    <ng-content />
  `,
  styleUrl: './panel-foot.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-panel-foot' },
})
export class OporPanelFoot {}
