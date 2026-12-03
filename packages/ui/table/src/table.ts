import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { OporTableScrollPrimitive } from '@opor/primitives/table';
import { OporEmptyState } from '@opor/ui/empty-state';
import { oporCssLength } from '@opor/ui/internal';
import { OporTextLink } from '@opor/ui/text-link';

/**
 * A column of a Table.
 * - `key`: the field of the row it shows (and the key of its `oporTableCell` template). `label`: its header.
 * - `align`: `end` (numbers) or `center`. `width`: a CSS width (a number is px).
 * - `wrap`: the text of this column wraps (long names, descriptions), never cut; `maxWidth` is where it starts.
 *   Cells stay on one line by default and the table scrolls sideways.
 * - `isMono`: monospace figures that line up (ids, numbers).
 * - `primary`: the column that becomes the row's link when the table is `isClickable` (the first if none is marked).
 * - `rowHeader`: its cells are row headers (`th scope="row"`), as the key column of a key-value table. They look like
 *   the other cells.
 * - `className` goes on the cells, `headerClassName` on the header cell.
 */
export interface OporTableColumn {
  key: string;
  label: string;
  align?: 'end' | 'center';
  width?: string | number;
  wrap?: boolean;
  maxWidth?: string | number;
  isMono?: boolean;
  primary?: boolean;
  rowHeader?: boolean;
  className?: string;
  headerClassName?: string;
}

/** The context of a cell template: `let-row` (the row), `let-i="index"` and `let-value="value"` (`row[key]`). */
export interface OporTableCellContext<T = unknown> {
  $implicit: T;
  index: number;
  value: unknown;
}

/** A row opened in a clickable Table: the row and its index. */
export interface OporTableRowEvent<T = unknown> {
  row: T;
  index: number;
}

/**
 * The content of a column's cells: `<ng-template oporTableCell="status" let-row>…</ng-template>`. Without one the cell
 * shows `row[key]`.
 */
@Directive({ selector: 'ng-template[oporTableCell]' })
export class OporTableCell {
  /** The column's key. */
  readonly oporTableCell = input.required<string>();
  readonly template = inject<TemplateRef<OporTableCellContext>>(TemplateRef);
  /** Types `let-row`, `let-i="index"` and `let-value="value"` in the template. */
  // A type guard for the template checker only: its arguments are not used at runtime
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(dir: OporTableCell, ctx: unknown): ctx is OporTableCellContext {
    return true;
  }
}

/** A second line under the primary cell (under its link, when the table is clickable): `<ng-template oporTableSub let-row>`. */
@Directive({ selector: 'ng-template[oporTableSub]' })
export class OporTableSub {
  readonly template = inject<TemplateRef<OporTableCellContext>>(TemplateRef);
  // A type guard for the template checker only: its arguments are not used at runtime
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(dir: OporTableSub, ctx: unknown): ctx is OporTableCellContext {
    return true;
  }
}

/** What an empty Table shows under its header: `<ng-template oporTableEmpty><opor-empty-state …/></ng-template>`. */
@Directive({ selector: 'ng-template[oporTableEmpty]' })
export class OporTableEmpty {
  readonly template = inject(TemplateRef);
}

// Clicks on these inside a cell do not open the row
const CONTROLS = 'button, a, input, select, textarea, label, [role="checkbox"], [role="switch"]';

/**
 * Table: a plain data table. Put it in a Card.
 *
 * - `columns` ({@link OporTableColumn}) and `rows`. A cell shows `row[key]`, or its `oporTableCell` template.
 * - `isClickable`: the whole row opens with the mouse (`(rowClick)`), and the primary column becomes a TextLink, so the
 *   row is reachable with Tab and named by its text. `oporTableSub` adds a line under that cell. Clicks on other
 *   controls inside a cell (buttons, links, inputs, labels) do not open the row.
 * - With no rows it shows the `oporTableEmpty` template, else an EmptyState that says "Nothing to show".
 * - `isDense` tightens the rows. `isRowSelected(row, i)` marks a row (`aria-current`, a tint and medium weight, never an edge); `rowClass(row, i)`
 *   adds classes to a row.
 * - Name it with `caption` (hidden) or `labelledBy` (the id of a visible title, as Card's `titleId`).
 * - Wider than its box, it scrolls sideways with a fade on the side that has more, and the scroll box takes a Tab stop
 *   named like the table; tabbing to a control out of view scrolls it into view. The fade works on any surface.
 *
 * ```html
 * <opor-table [columns]="columns" [rows]="rows" caption="Top SQL" isClickable (rowClick)="open($event.row)">
 *   <ng-template oporTableCell="status" let-row><opor-status [tone]="row.tone">{{ row.status }}</opor-status></ng-template>
 * </opor-table>
 * ```
 */
@Component({
  selector: 'opor-table',
  exportAs: 'oporTable',
  imports: [NgTemplateOutlet, OporTableScrollPrimitive, OporTextLink, OporEmptyState],
  template: `
    <div
      #scroller
      class="scroll"
      oporTableScrollPrimitive
      #scroll="oporTableScrollPrimitive"
      [label]="caption()"
      [labelledBy]="labelledBy()"
    >
      <table class="sheet" [attr.aria-labelledby]="labelledBy() || null">
        @if (caption()) {
          <caption class="opor-visually-hidden">{{ caption() }}</caption>
        }
        <thead>
          <tr>
            @for (c of columns(); track c.key) {
              <th scope="col" [class]="c.headerClassName ?? ''" [attr.data-align]="c.align ?? null" [style.width]="css(c.width)">{{ c.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track keyOf(row, i); let i = $index) {
            <tr
              data-opor-table-row
              [class]="rowClass()?.(row, i) ?? ''"
              [attr.data-clickable]="isClickable() ? '' : null"
              [attr.data-selected]="isRowSelected()?.(row, i) ? '' : null"
              [attr.aria-current]="isRowSelected()?.(row, i) ? 'true' : null"
              (click)="clickRow($event, row, i)"
            >
              @for (c of columns(); track c.key; let k = $index) {
                <ng-template #content>
                  @if (templates().get(c.key); as t) {
                    <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: row, index: i, value: valueOf(row, c.key) }" />
                  } @else {
                    {{ valueOf(row, c.key) }}
                  }
                </ng-template>
                <ng-template #cell>
                  @if (isClickable() && k === primary()) {
                    <button opor-text-link class="open" (click)="open(row, i)"><ng-container [ngTemplateOutlet]="content" /></button>
                  } @else {
                    <ng-container [ngTemplateOutlet]="content" />
                  }
                  @if (k === primary() && sub(); as s) {
                    <div class="sub"><ng-container [ngTemplateOutlet]="s.template" [ngTemplateOutletContext]="{ $implicit: row, index: i, value: valueOf(row, c.key) }" /></div>
                  }
                </ng-template>
                @if (c.rowHeader) {
                  <th
                    scope="row"
                    [class]="c.className ?? ''"
                    [attr.data-align]="c.align ?? null"
                    [attr.data-wrap]="c.wrap ? '' : null"
                    [attr.data-mono]="c.isMono ? '' : null"
                    [style.width]="css(c.width)"
                    [style.max-width]="c.wrap ? css(c.maxWidth) : null"
                  >
                    <ng-container [ngTemplateOutlet]="cell" />
                  </th>
                } @else {
                  <td
                    [class]="c.className ?? ''"
                    [attr.data-align]="c.align ?? null"
                    [attr.data-wrap]="c.wrap ? '' : null"
                    [attr.data-mono]="c.isMono ? '' : null"
                    [style.width]="css(c.width)"
                    [style.max-width]="c.wrap ? css(c.maxWidth) : null"
                  >
                    <ng-container [ngTemplateOutlet]="cell" />
                  </td>
                }
              }
            </tr>
          } @empty {
            <tr class="empty">
              <td [attr.colspan]="columns().length">
                @if (empty(); as e) {
                  <ng-container [ngTemplateOutlet]="e.template" />
                } @else {
                  <opor-empty-state [title]="scroll.emptyText()" [attr.lang]="scroll.langAttribute()" />
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styleUrl: './table.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-table',
    '[attr.data-dense]': 'isDense() ? "" : null',
  },
})
export class OporTable<T = Record<string, unknown>> {
  readonly columns = input.required<readonly OporTableColumn[]>();
  readonly rows = input<readonly T[]>([]);
  /** The field that identifies a row (default "id"), or a function of the row and its index. */
  readonly rowKey = input<string | ((row: T, index: number) => unknown)>('id');
  /** Each row opens something: the whole row with the mouse, its primary cell's link with the keyboard. */
  readonly isClickable = input(false, { transform: booleanAttribute });
  /** Tighter rows. */
  readonly isDense = input(false, { transform: booleanAttribute });
  /** The table's name, in a hidden caption. */
  readonly caption = input<string | null | undefined>(undefined);
  /** The id of a visible title that names the table. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** Classes for a row. */
  readonly rowClass = input<((row: T, index: number) => string | null | undefined) | undefined>(undefined);
  /** Tints the rows it returns true for (the row whose details are open). */
  readonly isRowSelected = input<((row: T, index: number) => boolean) | undefined>(undefined);
  /** A row opened (only when `isClickable`): with the mouse anywhere on it, or its link with the keyboard. */
  readonly rowClick = output<OporTableRowEvent<T>>();

  private readonly cells = contentChildren(OporTableCell);
  protected readonly sub = contentChild(OporTableSub);
  protected readonly empty = contentChild(OporTableEmpty);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly css = oporCssLength;
  protected readonly templates = computed(() => new Map(this.cells().map((c) => [c.oporTableCell(), c.template])));
  protected readonly primary = computed(() => Math.max(0, this.columns().findIndex((c) => c.primary)));

  constructor() {
    // Edge fades: data-fade-start / data-fade-end on the host while there is more in that direction. Written to the
    // DOM, no change detection
    let frame = 0;
    let observer: ResizeObserver | null = null;
    let unlisten: () => void = () => undefined;
    afterNextRender(() => {
      const el = this.scroller().nativeElement;
      const check = () => {
        frame = 0;
        const max = el.scrollWidth - el.clientWidth;
        const x = Math.abs(el.scrollLeft); // right to left gives negative values
        this.host.toggleAttribute('data-fade-start', max > 1 && x > 1);
        this.host.toggleAttribute('data-fade-end', max > 1 && x < max - 1);
      };
      const queue = () => {
        if (!frame) frame = requestAnimationFrame(check);
      };
      check();
      el.addEventListener('scroll', queue, { passive: true });
      observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
      observer?.observe(el);
      if (el.firstElementChild) observer?.observe(el.firstElementChild);
      unlisten = () => el.removeEventListener('scroll', queue);
    });
    inject(DestroyRef).onDestroy(() => {
      unlisten();
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  protected keyOf(row: T, i: number): unknown {
    const key = this.rowKey();
    if (typeof key === 'function') return key(row, i);
    return (row as Record<string, unknown>)?.[key] ?? i;
  }

  protected valueOf(row: T, key: string): unknown {
    return (row as Record<string, unknown>)?.[key];
  }

  protected clickRow(event: MouseEvent, row: T, index: number): void {
    if (!this.isClickable()) return;
    if ((event.target as Element | null)?.closest?.(CONTROLS)) return;
    this.rowClick.emit({ row, index });
  }

  protected open(row: T, index: number): void {
    this.rowClick.emit({ row, index });
  }
}
