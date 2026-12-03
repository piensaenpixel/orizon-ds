import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { OporTemplateCardPrimitive } from '@opor/primitives/list-row';
import { OporIcon } from '@opor/ui/internal';

/** `md` (default) with a preview, or `sm`: a compact card without one. */
export type OporTemplateCardSize = 'sm' | 'md';

/**
 * TemplateCard: a template to start from (a dashboard, a source to drag). The whole card is one `<button>`: its name
 * is the title and the meta, and the description is read after it (aria-describedby).
 *
 * - `title` on top with an icon in `[slot=icon-start]` (decoration); `meta`, or `[slot=meta]` (a Badge), on the end
 *   side of the title.
 * - The default slot is a preview: decorative and hidden from screen readers. It sits inside a button, so build it
 *   with spans (no divs, headings or controls).
 * - `selected` makes it a toggle (aria-pressed: a ring and a check) when several can be picked; for one choice among a
 *   few use OptionGroup. If the card can also be dragged, a click (Enter, Space) must do what dropping it does.
 * - `size="sm"`: a compact card. `isMono` writes the title in mono.
 *
 * ```html
 * <button opor-template-card title="Load health" description="Last load per source" meta="6 charts"><svg slot="icon-start" lucideLayoutGrid></svg></button>
 * ```
 */
@Component({
  selector: 'button[opor-template-card]',
  exportAs: 'oporTemplateCard',
  imports: [OporIcon],
  hostDirectives: [{ directive: OporTemplateCardPrimitive, inputs: ['description', 'selected', 'describedBy'] }],
  template: `
    <span class="head">
      <span class="heading">
        <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
        <span class="title">{{ title() }}</span>
      </span>
      <span class="meta">
        @if (hasMeta()) {
          {{ meta() }}
        }
        <ng-content select="[slot=meta]" />
        @if (card.selected()) {
          <svg opor-icon name="check" class="check" data-opor-own></svg>
        }
      </span>
    </span>
    <span class="preview" data-opor-own aria-hidden="true"><ng-content /></span>
    @if (card.description()) {
      <span class="description" [id]="card.descriptionId" aria-hidden="true">{{ card.description() }}</span>
    }
  `,
  styleUrl: './template-card.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-template-card',
    // `title` is the card's name, not a native tooltip
    '[attr.title]': 'null',
    '[attr.data-size]': 'size()',
    '[attr.data-mono]': 'isMono() ? "" : null',
    '[attr.data-selected]': 'card.selected() ? "" : null',
  },
})
export class OporTemplateCard {
  readonly title = input.required<string>();
  /** Short text on the end side of the title ("4 steps"). */
  readonly meta = input<string | number | null | undefined>(undefined);
  readonly size = input<OporTemplateCardSize>('md');
  /** The title in mono. */
  readonly isMono = input(false, { transform: booleanAttribute });

  protected readonly card = inject(OporTemplateCardPrimitive);
  protected readonly hasMeta = computed(() => {
    const meta = this.meta();
    return meta !== null && meta !== undefined && meta !== '';
  });
}
