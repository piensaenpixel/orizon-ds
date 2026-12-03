import { Directionality } from '@angular/cdk/bidi';
import { Directive, booleanAttribute, computed, forwardRef, inject, input } from '@angular/core';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporTitledSurface } from '@opor/primitives/core';

/** The side a SidePanel docks on, following the reading direction: `end` (the default) or `start`. */
export type OporSidePanelSide = 'start' | 'end';

/**
 * Headless SidePanel: a modal dialog docked on one side, to look at one item without leaving the list. See
 * `OporTitledSurface` for the open state, the title, the description, the close button and the focus.
 *
 * - `side`: `end` (the default) or `start` (a navigation drawer). In a right-to-left page `end` is the left
 *   (`isOnLeft()`).
 * - `isInline`: drawn in place as a region named by its title, not a dialog; `isOpen` and the close button do not
 *   apply.
 * - The sections inside get heading level 3.
 */
@Directive({
  selector: '[oporSidePanelPrimitive]',
  exportAs: 'oporSidePanelPrimitive',
  providers: [{ provide: OPOR_SECTION_LEVEL, useExisting: forwardRef(() => OporSidePanelPrimitive) }],
})
export class OporSidePanelPrimitive extends OporTitledSurface {
  readonly side = input<OporSidePanelSide>('end');
  readonly isInline = input(false, { transform: booleanAttribute });

  private readonly dir = inject(Directionality, { optional: true });
  protected override readonly isModal = computed(() => !this.isInline());
  /** It sits on the left of the screen (start in a left-to-right page, end in a right-to-left one). */
  readonly isOnLeft = computed(() => (this.side() === 'start') !== (this.dir?.value === 'rtl'));
}
