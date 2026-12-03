import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input } from '@angular/core';
import { oporDevWarn, oporId, oporIdList, oporOptionalBoolean } from '@opor/primitives/core';

/** What a row is: a link (`href`), a button (the default) or static text (`isStatic`). */
export type OporListRowKind = 'link' | 'button' | 'static';

/** `current` marks where you are: true (or `'true'`), or the kind of place (aria-current). */
export type OporListRowCurrent = boolean | 'page' | 'step' | 'location' | 'date' | 'time' | 'true';

/**
 * Headless list of rows: `role="list"`, named by `label` when nothing visible names it. The rows inside
 * (`OporListRowPrimitive`) become its list items.
 *
 * ```html
 * <div oporListRowsPrimitive label="Databases">…rows…</div>
 * ```
 */
@Directive({
  selector: '[oporListRowsPrimitive]',
  exportAs: 'oporListRowsPrimitive',
  host: {
    role: 'list',
    '[attr.aria-label]': 'label() || null',
  },
})
export class OporListRowsPrimitive {
  /** Names the list when nothing visible does. */
  readonly label = input<string | null | undefined>(undefined);
}

/**
 * Headless row of a list: no template, no styles. It decides what the row is and the ARIA of its interactive element,
 * which the UI renders inside the host (the host itself is the list item):
 *
 * - `kind()`: `link` with `href`, `static` with `isStatic`, else `button`.
 * - `selected` (left out: the row cannot be selected) makes a button row a toggle: `ariaPressed()` is `"true"` or
 *   `"false"`. A link or a static row ignores it, with a warning in development.
 * - `current` marks where you are: `ariaCurrent()` is `page` on a link given `true`, else the value (`true`, `step`…).
 *   A static row ignores it, with a warning.
 * - Inside an `OporListRowsPrimitive` the host is a `listitem`.
 *
 * ```html
 * <div oporListRowPrimitive #row="oporListRowPrimitive" [selected]="picked()">
 *   <button type="button" [attr.aria-pressed]="row.ariaPressed()">Response time</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[oporListRowPrimitive]',
  exportAs: 'oporListRowPrimitive',
  host: {
    '[attr.role]': 'list ? "listitem" : null',
  },
})
export class OporListRowPrimitive {
  /** A row that opens a page: the row is a link. */
  readonly href = input<string | null | undefined>(undefined);
  /** A row that only shows something: no hover, nothing to click. */
  readonly isStatic = input(false, { transform: booleanAttribute });
  /** Picked or not; left out, the row cannot be picked. Makes a button row a toggle (aria-pressed). */
  readonly selected = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  /** Where you are (aria-current). */
  readonly current = input<OporListRowCurrent | null | undefined>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly list = inject(OporListRowsPrimitive, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly kind = computed<OporListRowKind>(() => (this.isStatic() ? 'static' : this.href() ? 'link' : 'button'));
  /** The row is a toggle: a button row given `selected`. */
  readonly isSelectable = computed(() => this.kind() === 'button' && this.selected() !== undefined);
  /** Picked: drawn with a background, medium weight and a check. */
  readonly isOn = computed(() => this.isSelectable() && !!this.selected());
  readonly isCurrent = computed(() => this.kind() !== 'static' && !!this.current());
  readonly ariaPressed = computed(() => (this.isSelectable() ? String(!!this.selected()) : null));
  readonly ariaCurrent = computed(() => {
    const current = this.current();
    if (!this.isCurrent()) return null;
    if (current === true) return this.kind() === 'link' ? 'page' : 'true';
    return String(current);
  });

  constructor() {
    afterNextRender(() => {
      if (this.href() && !this.isStatic() && this.selected() !== undefined) {
        oporDevWarn('A ListRow with href is a link: mark it with current, not selected.', this.host);
      }
      if (this.isStatic() && (this.selected() !== undefined || this.current() || this.href())) {
        oporDevWarn('A static ListRow takes no href, selected or current. Put a control in [slot=end].', this.host);
      }
    });
  }
}

/**
 * Headless template card on a native `<button>`: one button whose name is its content (the title) and whose
 * description is read after it. `selected` (left out: not a toggle) sets aria-pressed. `description` links
 * `descriptionId`, which the UI puts on the element that shows it; `describedBy` adds more ids.
 *
 * ```html
 * <button oporTemplateCardPrimitive #card="oporTemplateCardPrimitive" description="Last load per source">
 *   Load health <span [id]="card.descriptionId" aria-hidden="true">Last load per source</span>
 * </button>
 * ```
 */
@Directive({
  selector: 'button[oporTemplateCardPrimitive]',
  exportAs: 'oporTemplateCardPrimitive',
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'ariaPressed()',
    '[attr.aria-describedby]': 'ariaDescribedBy()',
  },
})
export class OporTemplateCardPrimitive {
  readonly description = input<string | null | undefined>(undefined);
  /** Picked or not, when several can be picked; left out, the card is not a toggle. */
  readonly selected = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  /** More ids for aria-describedby, after the description. */
  readonly describedBy = input<string | null | undefined>(undefined);

  readonly ariaPressed = computed(() => {
    const selected = this.selected();
    return selected === undefined ? null : String(selected);
  });
  /** The id of the element that shows the description. */
  readonly descriptionId = oporId('opor-template-card-description');
  readonly ariaDescribedBy = computed(() => oporIdList(this.description() && this.descriptionId, this.describedBy()));
}
