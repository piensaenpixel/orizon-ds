import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { OporSectionTitlePrimitive } from '@opor/primitives/section-title';

/**
 * SectionTitle: the small uppercase heading of a section inside a panel or a card, with an optional action on the end
 * side (`[slot=actions]`). Static: no behaviour of its own.
 *
 * - The default slot is the heading's text.
 * - The heading (`role="heading"` with `aria-level`) fits the outline of the page and never changes the look: `level`
 *   (2 to 6) when given, else the level of the surface around it (h3 inside a Modal or a SidePanel, whose title is an
 *   h2), else h2. Wrap a block of your own in `[oporSectionLevel]="3"` to set it for every title inside.
 *
 * ```html
 * <opor-section-title>Sources <button opor-button size="sm" slot="actions">Add</button></opor-section-title>
 * ```
 */
@Component({
  selector: 'opor-section-title',
  exportAs: 'oporSectionTitle',
  hostDirectives: [{ directive: OporSectionTitlePrimitive, inputs: ['level'] }],
  template: `
    <!-- One element for every level: the projected text has one place to go -->
    <div class="heading" role="heading" [attr.aria-level]="primitive.headingLevel()"><ng-content /></div>
    <span class="actions"><ng-content select="[slot=actions]" /></span>
  `,
  styleUrl: './section-title.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-section-title' },
})
export class OporSectionTitle {
  protected readonly primitive = inject(OporSectionTitlePrimitive);
}
