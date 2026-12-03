import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  viewChild,
} from '@angular/core';
import { OPOR_SECTION_LEVEL, type OporSectionLevelContext, oporClampLevel, oporId } from '@opor/primitives/core';
import { oporHasContent } from '@opor/ui/internal';

/** The heading level of the card's title, to fit the page outline. */
export type OporCardLevel = 2 | 3 | 4 | 5 | 6;

/**
 * Card: the base surface. Static: no behaviour, no focus.
 *
 * - `title` gives it a header: the title is a heading (h3 by default; `level` 2 to 6 fits it to the page outline),
 *   with an icon from `[slot=icon-start]` (decoration) and `meta`, short grey text on the end side.
 * - `[slot=actions]` goes on the end side of the header (a header with only actions is drawn too).
 * - `[slot=footer]` goes under a line, full width.
 * - `isPadded` pads the body, never the header or the footer.
 * - The sections inside it (SectionTitle, CollapsibleSection) are one level below its title (`OPOR_SECTION_LEVEL`);
 *   without a title they keep the level around it.
 * - `titleId` sets the heading's id, to name something inside the card with `aria-labelledby`.
 * - Empty slots draw nothing.
 *
 * ```html
 * <opor-card title="Installation health" meta="2 to review" isPadded>…<button opor-button slot="actions" size="sm">Test</button></opor-card>
 * ```
 */
@Component({
  selector: 'opor-card',
  exportAs: 'oporCard',
  // The sections inside (SectionTitle, CollapsibleSection) sit one level below its title
  providers: [
    {
      provide: OPOR_SECTION_LEVEL,
      useFactory: (): OporSectionLevelContext => {
        const card = inject(OporCard);
        const parent = inject(OPOR_SECTION_LEVEL, { optional: true, skipSelf: true });
        return { level: computed(() => (card.title() ? card.level() + 1 : parent?.level())) };
      },
    },
  ],
  template: `
    <div class="head">
      @if (title()) {
        <div class="heading">
          <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
          @switch (level()) {
            @case (2) { <h2 class="title" [id]="headingId()">{{ title() }}</h2> }
            @case (4) { <h4 class="title" [id]="headingId()">{{ title() }}</h4> }
            @case (5) { <h5 class="title" [id]="headingId()">{{ title() }}</h5> }
            @case (6) { <h6 class="title" [id]="headingId()">{{ title() }}</h6> }
            @default { <h3 class="title" [id]="headingId()">{{ title() }}</h3> }
          }
        </div>
      }
      <div class="end">
        @if (hasMeta()) {
          <span class="meta">{{ meta() }}</span>
        }
        <span #actions class="actions"><ng-content select="[slot=actions]" /></span>
      </div>
    </div>
    <div class="body"><ng-content /></div>
    <div class="foot"><ng-content select="[slot=footer]" /></div>
  `,
  styleUrl: './card.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-card',
    // `title` is the heading, not a native tooltip
    '[attr.title]': 'null',
    '[attr.data-has-head]': 'hasHead() ? "" : null',
    '[attr.data-padded]': 'isPadded() ? "" : null',
  },
})
export class OporCard {
  /** The heading of the card. Without it (and without actions) there is no header. */
  readonly title = input<string | null | undefined>(undefined);
  /** The heading's id, to name something inside the card (`aria-labelledby`). Default: a generated id. */
  readonly titleId = input<string | null | undefined>(undefined);
  /** Short grey text on the end side of the header ("2 to review"). */
  readonly meta = input<string | number | null | undefined>(undefined);
  /** The heading level, 2 to 6 (3 by default). */
  readonly level = input<OporCardLevel, unknown>(3, {
    transform: (value: unknown) => oporClampLevel(numberAttribute(value, 3)) as OporCardLevel,
  });
  /** Pads the body (never the header or the footer). */
  readonly isPadded = input(false, { transform: booleanAttribute });

  private readonly ownId = oporId('opor-card-title');
  protected readonly headingId = computed(() => this.titleId() || this.ownId);
  protected readonly hasMeta = computed(() => {
    const meta = this.meta();
    return meta !== null && meta !== undefined && meta !== '';
  });
  private readonly actionsEl = viewChild.required<ElementRef<HTMLElement>>('actions');
  private readonly hasActions = oporHasContent(() => this.actionsEl().nativeElement);
  protected readonly hasHead = computed(() => !!this.title() || this.hasActions() || this.hasMeta());
}
