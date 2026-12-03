import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { OPOR_TONES, type OporTone, oporDevWarn, oporIsCut, oporIsSheet, oporOptionalBoolean, oporResize, oporWarnUnknownTone } from '@opor/primitives/core';
import { OporListRowPrimitive } from '@opor/primitives/list-row';
import { OporIcon, oporHasContent } from '@opor/ui/internal';
import { OporTooltip } from '@opor/ui/tooltip';
import { OporListRows } from './list-rows';

/** `md` (default, 40px) or `sm`, a dense row for a picker list (34px). */
export type OporListRowSize = 'sm' | 'md';

/** The colour of the start icon (and of its tile, `isTile`). */
export type OporListRowTone = OporTone;

/**
 * ListRow: one item of a list. Three kinds (`OporListRowPrimitive`):
 *
 * - A row that opens something (default): a `<button>` (`(activate)` on click), or an `<a>` with `href`. Never put a
 *   control inside it: a control goes in `[slot=end]`, rendered beside the row, never nested.
 * - `isStatic`: a row that only shows something (an item of a feed). No hover, no chevron; its content may hold a
 *   Badge or a code line, and `[slot=end]` a control.
 * - `selected` (a button row) makes it a toggle (aria-pressed), for the row whose detail shows next to the list;
 *   `current` marks where you are (aria-current; a link takes `current`, never `selected`). Both draw a background,
 *   medium weight and a check at the end (before the chevron, if any), as Menu marks its current item: the
 *   background alone is too faint. Never a bar on the start side.
 * - `disabled`: a button row is natively disabled; a link row gets aria-disabled, leaves the tab order and ignores
 *   clicks (it does not navigate).
 *
 * Parts: `[slot=start]` (an icon or a status dot: decoration; `tone` colours it and `isTile` puts it in a tinted
 * tile; say what a dot means with `startLabel`, read before the title); `title` and `description` (a second line);
 * the default slot under them; `meta` (short text) and `[slot=meta]` (a Badge) on the end side, then the chevron
 * (`hasChevron`: shown on rows that open something by default).
 *
 * Titles and descriptions that do not fit end in an ellipsis, and only then the whole text shows in a Tooltip (on
 * hover and keyboard focus; a static row cannot take focus, so it keeps a native title). `isWrapped` breaks them into
 * lines instead, and on a phone they always wrap. `size="sm"` is a dense row; `isMono` writes the title in mono.
 *
 * ```html
 * <opor-list-row title="Nightly index review" description="Every day at 06:00" meta="2 min ago" (activate)="open()">
 *   <svg slot="start" lucideWorkflow></svg>
 * </opor-list-row>
 * ```
 */
@Component({
  selector: 'opor-list-row',
  exportAs: 'oporListRow',
  imports: [NgTemplateOutlet, OporIcon, OporTooltip],
  hostDirectives: [{ directive: OporListRowPrimitive, inputs: ['href', 'isStatic', 'selected', 'current', 'disabled'] }],
  template: `
    <ng-template #end><span #endEl class="end"><ng-content select="[slot=end]" /></span></ng-template>
    <ng-template #inner>
      <span class="start" data-opor-own aria-hidden="true"><ng-content select="[slot=start]" /></span>
      @if (startLabel()) {
        <span class="opor-visually-hidden">{{ startLabel() }}: </span>
      }
      <span class="main">
        <span #titleEl class="title">{{ title() }}</span>
        @if (description()) {
          <span #descriptionEl class="description">{{ description() }}</span>
        }
        <ng-content />
      </span>
      @if (hasMeta()) {
        <span class="meta">{{ meta() }}</span>
      }
      <span class="meta-slot"><ng-content select="[slot=meta]" /></span>
      @if (row.isOn() || row.isCurrent()) {
        <svg opor-icon name="check" class="check" data-opor-own></svg>
      }
      @if (showChevron()) {
        <svg opor-icon name="chevron-right" class="chevron" data-opor-own></svg>
      }
    </ng-template>

    @switch (row.kind()) {
      @case ('static') {
        <div class="entry" [attr.title]="isCut() ? tip() : null">
          <ng-container [ngTemplateOutlet]="inner" />
          <ng-container [ngTemplateOutlet]="end" />
        </div>
      }
      @case ('link') {
        <a
          class="entry"
          [attr.href]="row.href()"
          [attr.aria-disabled]="row.disabled() ? 'true' : null"
          [attr.tabindex]="row.disabled() ? -1 : null"
          [attr.aria-current]="row.ariaCurrent()"
          [attr.aria-describedby]="describedBy() || null"
          [oporTooltip]="isCut() ? tip() : null"
          oporTooltipVariant="label"
          (click)="linkClick($event)"
          ><ng-container [ngTemplateOutlet]="inner"
        /></a>
        <ng-container [ngTemplateOutlet]="end" />
      }
      @default {
        <button
          type="button"
          class="entry"
          [attr.aria-pressed]="row.ariaPressed()"
          [attr.aria-current]="row.ariaCurrent()"
          [attr.aria-describedby]="describedBy() || null"
          [disabled]="row.disabled()"
          [oporTooltip]="isCut() ? tip() : null"
          oporTooltipVariant="label"
          (click)="activate.emit($event)"
        >
          <ng-container [ngTemplateOutlet]="inner" />
        </button>
        <ng-container [ngTemplateOutlet]="end" />
      }
    }
  `,
  styleUrl: './list-row.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-list-row',
    // `title` is the row's text, not a native tooltip on the host
    '[attr.title]': 'null',
    '[attr.data-kind]': 'row.kind()',
    '[attr.data-size]': 'size()',
    '[attr.data-tone]': 'tone() === "neutral" ? null : tone()',
    '[attr.data-tile]': 'isTile() ? "" : null',
    '[attr.data-mono]': 'isMono() ? "" : null',
    '[attr.data-wrapped]': 'isWrapped() || isPhone() ? "" : null',
    '[attr.data-selectable]': 'row.isSelectable() ? "" : null',
    '[attr.data-on]': 'row.isOn() || row.isCurrent() ? "" : null',
    '[attr.data-has-end]': 'hasEnd() ? "" : null',
    '[attr.data-list]': 'list?.variant() ?? null',
    '[attr.data-cut]': 'isCut() ? "" : null',
  },
})
export class OporListRow {
  readonly title = input.required<string>();
  /** A second line under the title. */
  readonly description = input<string | null | undefined>(undefined);
  /** Short text on the end side ("2 min ago"). */
  readonly meta = input<string | number | null | undefined>(undefined);
  /** What the start (a status dot) means, read before the title ("Error"). Leave it out when the title says it. */
  readonly startLabel = input<string | null | undefined>(undefined);
  /** The colour of the start icon. */
  readonly tone = input<OporListRowTone>('neutral');
  /** The start icon in a tinted 28px tile. */
  readonly isTile = input(false, { transform: booleanAttribute });
  /** The chevron at the end; by default on rows that open something (not static ones, not toggles). */
  readonly hasChevron = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  readonly size = input<OporListRowSize>('md');
  /** The title in mono (an identifier, a table name). */
  readonly isMono = input(false, { transform: booleanAttribute });
  /** Title and description break into lines instead of ending in an ellipsis. */
  readonly isWrapped = input(false, { transform: booleanAttribute });
  /** More ids for the row's aria-describedby. */
  readonly describedBy = input<string | null | undefined>(undefined);
  /** The row (button or link) was clicked. Not emitted by a static row, nor by the control in `[slot=end]`. */
  readonly activate = output<MouseEvent>();

  protected readonly row = inject(OporListRowPrimitive);
  protected readonly list = inject(OporListRows, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly titleEl = viewChild<ElementRef<HTMLElement>>('titleEl');
  private readonly descriptionEl = viewChild<ElementRef<HTMLElement>>('descriptionEl');
  private readonly endEl = viewChild<ElementRef<HTMLElement>>('endEl');
  protected readonly hasEnd = oporHasContent(() => this.endEl()?.nativeElement);
  // The 640px line is the library's phone width: nothing is cut there, titles and descriptions wrap
  protected readonly isPhone = oporIsSheet();

  protected readonly hasMeta = computed(() => {
    const meta = this.meta();
    return meta !== null && meta !== undefined && meta !== '';
  });
  protected readonly showChevron = computed(() => this.hasChevron() ?? (this.row.kind() !== 'static' && !this.row.isSelectable()));
  protected readonly tip = computed(() => [this.title(), this.description()].filter(Boolean).join('. '));
  /** The title or the description ends in an ellipsis: only then the tooltip shows. */
  protected readonly isCut = signal(false);

  /** A disabled link row does not navigate and emits nothing. */
  protected linkClick(event: MouseEvent): void {
    if (this.row.disabled()) {
      event.preventDefault();
      return;
    }
    this.activate.emit(event);
  }

  constructor() {
    oporWarnUnknownTone('A ListRow', this.tone, OPOR_TONES);
    oporResize(
      () => [this.title(), this.description(), this.row.kind(), this.isWrapped(), this.isPhone(), this.titleEl()?.nativeElement, this.descriptionEl()?.nativeElement],
      () => {
        const wrapped = this.isWrapped() || this.isPhone();
        this.isCut.set(!wrapped && (oporIsCut(this.titleEl()?.nativeElement) || oporIsCut(this.descriptionEl()?.nativeElement)));
      },
    );
    afterNextRender(() => {
      const start = this.host.querySelector(':scope .start');
      if (start?.childElementCount && this.startLabel() === undefined && start.querySelector('[aria-label], opor-status-dot')) {
        oporDevWarn('A ListRow start that says something (a status dot) needs startLabel ("Error"): the start is hidden from screen readers.', this.host);
      }
    });
  }
}
