import { Directive, input } from '@angular/core';
import { oporOptionalNumber, oporSectionLevel } from '@opor/primitives/core';

/**
 * Headless section title: the heading level of a section inside a panel or a card. No template, no styles.
 *
 * `headingLevel()` is the level to render (2 to 6): `level` when given, else the level the surface around it provides
 * (`OPOR_SECTION_LEVEL`: 3 inside a Modal or a SidePanel, or what a `[oporSectionLevel]` block sets), else 2. The look
 * never depends on it: the level only fits the heading to the outline of the page.
 *
 * ```html
 * <div oporSectionTitlePrimitive #t="oporSectionTitlePrimitive">…render an h{{ t.headingLevel() }}…</div>
 * ```
 */
@Directive({
  selector: '[oporSectionTitlePrimitive]',
  exportAs: 'oporSectionTitlePrimitive',
  host: { '[attr.data-level]': 'headingLevel()' },
})
export class OporSectionTitlePrimitive {
  /** The heading level, 2 to 6. Default: the surface's, else 2. */
  readonly level = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });

  /** The level to render, clamped to 2..6. */
  readonly headingLevel = oporSectionLevel(() => this.level());
}
