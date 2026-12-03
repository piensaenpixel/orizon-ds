import { Directive, booleanAttribute, computed, input, output } from '@angular/core';
import { oporId, oporOptionalNumber, oporSectionLevel, oporTwoWay } from '@opor/primitives/core';

/**
 * Headless collapsible section: a header button that folds the content under it (a block of a side list). No
 * template, no styles.
 *
 * - `[(isExpanded)]` (open by default). Only the person emits `isExpandedChange`; binding the input never does.
 * - `isForcedOpen` keeps it open whatever the person does (a search that matches inside): `isShown()` stays true and
 *   `toggle()` does nothing. Mark the button `aria-disabled` then, and keep it focusable.
 * - The header is a heading: `headingLevel()` is `level`, else the level of the surface around it
 *   (`OPOR_SECTION_LEVEL`), else 2. Put the button inside an element with `role="heading"` and that `aria-level`.
 * - `triggerId` and `contentId` link the button (`aria-controls`) and the content (`aria-labelledby`).
 *
 * The UI binds `aria-expanded="isShown()"` on its button and calls `toggle()` on click.
 */
@Directive({
  selector: '[oporCollapsibleSectionPrimitive]',
  exportAs: 'oporCollapsibleSectionPrimitive',
  host: {
    '[attr.data-expanded]': 'isShown() ? "" : null',
    '[attr.data-forced-open]': 'isForcedOpen() ? "" : null',
  },
})
export class OporCollapsibleSectionPrimitive {
  /** Open (true by default). Two-way: `[(isExpanded)]`. */
  readonly isExpanded = input(true, { transform: booleanAttribute });
  /** Only the person (a click on the header) emits it. */
  readonly isExpandedChange = output<boolean>();
  /** Stays open whatever the person does. */
  readonly isForcedOpen = input(false, { transform: booleanAttribute });
  /** The heading level of the header, 2 to 6. Default: the surface's, else 2. */
  readonly level = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });

  private readonly expanded = oporTwoWay(this.isExpanded, this.isExpandedChange);
  /** Open on screen: forced open, or expanded. */
  readonly isShown = computed(() => this.isForcedOpen() || this.expanded.value());
  /** The level of the heading that holds the header button. */
  readonly headingLevel = oporSectionLevel(() => this.level());

  private readonly id = oporId('opor-collapsible');
  /** The id of the header button. */
  readonly triggerId = `${this.id}-trigger`;
  /** The id of the content it folds. */
  readonly contentId = `${this.id}-content`;

  /** Folds or unfolds it, as the person did. Does nothing while forced open. */
  toggle(): void {
    if (!this.isForcedOpen()) this.expanded.set(!this.expanded.value());
  }
}
