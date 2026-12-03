import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { OporChipCheckPrimitive, OporChipGroupPrimitive, OporChipPrimitive, OporChipRemovePrimitive } from '@opor/primitives/chip';
import { oporId } from '@opor/primitives/core';
import { OporIcon, oporTextOf } from '@opor/ui/internal';

/**
 * Chip on a native `<button>`.
 *
 * - `variant="filter"` (default): a pill in a filter row. `selected` when on (`aria-pressed`): the text colour, medium
 *   weight and a ring. An optional `count` goes after the label.
 * - `variant="action"`: a tinted pill that adds something (a suggestion).
 * - `isFloating`: opaque, with a 1px ring, for a chip over a canvas.
 * - `[slot=icon-start]`: an icon before the label (decoration). `disabled`: native.
 *
 * ```html
 * <button opor-chip [selected]="reason === 'all'" [count]="14" (click)="reason = 'all'">All</button>
 * ```
 */
@Component({
  selector: 'button[opor-chip]',
  exportAs: 'oporChip',
  hostDirectives: [{ directive: OporChipPrimitive, inputs: ['variant', 'selected', 'disabled'] }],
  template: `
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <span class="text"><ng-content /></span>
    @if (hasCount()) {
      <span class="opor-visually-hidden" data-opor-own>, </span><span class="count" data-opor-own>{{ count() }}</span>
    }
  `,
  styleUrl: './chip.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-chip',
    '[attr.data-variant]': 'chip.variant()',
    '[attr.data-floating]': 'isFloating() ? "" : null',
  },
})
export class OporChip {
  /** A count after the label (the rows a filter leaves). */
  readonly count = input<number | string | null | undefined>(undefined);
  /** Opaque with a 1px ring, over a canvas. */
  readonly isFloating = input(false, { transform: booleanAttribute });

  protected readonly chip = inject(OporChipPrimitive);
  protected readonly hasCount = computed(() => {
    const count = this.count();
    return count !== null && count !== undefined && count !== '';
  });
}

/**
 * Check chip on a native `<button>`: a selectable chip with a check (`role="checkbox"`); several can be on. Ticked, it
 * shows a check and a ring (shape, not colour alone).
 *
 * - `[(isChecked)]`, `formControlName` or `ngModel` (a boolean). Named by its text.
 * - `disabled` when it is not available; `disabled isDisabledInteractive` keeps it focusable ("Coming soon").
 * - `isFloating`: opaque, over a canvas.
 *
 * ```html
 * <button opor-chip-check [(isChecked)]="dbs['PROD-01']">PROD-01</button>
 * ```
 */
@Component({
  selector: 'button[opor-chip-check]',
  exportAs: 'oporChipCheck',
  imports: [OporIcon],
  hostDirectives: [
    {
      directive: OporChipCheckPrimitive,
      inputs: ['isChecked', 'disabled', 'isDisabledInteractive', 'isRequired', 'isInvalid', 'label', 'labelledBy', 'id', 'describedBy'],
      outputs: ['isCheckedChange'],
    },
  ],
  template: `
    <span class="box" data-opor-own aria-hidden="true"><svg class="check" opor-icon name="check"></svg></span>
    <span class="text"><ng-content /></span>
  `,
  styleUrl: './chip-check.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-chip-check',
    '[attr.data-floating]': 'isFloating() ? "" : null',
  },
})
export class OporChipCheck {
  /** Opaque with a 1px ring, over a canvas. */
  readonly isFloating = input(false, { transform: booleanAttribute });

  protected readonly check = inject(OporChipCheckPrimitive);
}

/**
 * Tag chip: a static chip with its own remove button (a recipient, a picked value). The chip itself is not a button.
 *
 * - The remove button is named "Remove {text}" (from OporI18n); pass `removeLabel` when the text is not plain.
 * - `(remove)`: the person pressed it; remove the chip. Focus then goes to the next remove button in the row, else the
 *   previous one, else to `removeFocus` (the field that adds chips).
 * - `[slot=icon-start]`: an icon before the text (decoration). `isFloating`: opaque, over a canvas.
 *
 * ```html
 * <opor-chip-tag [removeFocus]="field" (remove)="drop(m)">{{ m }}</opor-chip-tag>
 * ```
 */
@Component({
  selector: 'opor-chip-tag',
  exportAs: 'oporChipTag',
  imports: [OporIcon, OporChipRemovePrimitive],
  template: `
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <span #textEl class="text"><ng-content /></span>
    <button
      oporChipRemovePrimitive
      class="remove"
      data-opor-own
      [text]="text()"
      [label]="removeLabel()"
      [focusAfter]="removeFocus()"
      (removed)="remove.emit()"
    >
      <svg opor-icon name="x"></svg>
    </button>
  `,
  styleUrl: './chip-tag.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-chip-tag',
    '[attr.data-floating]': 'isFloating() ? "" : null',
  },
})
export class OporChipTag {
  /** The whole name of the remove button. Default: "Remove " and the chip's text. */
  readonly removeLabel = input<string | null | undefined>(undefined);
  /** Where focus goes when this was the last chip of the row. */
  readonly removeFocus = input<HTMLElement | { focus(): void } | null | undefined>(undefined);
  /** Opaque with a 1px ring, over a canvas. */
  readonly isFloating = input(false, { transform: booleanAttribute });
  /** The person pressed the remove button. */
  readonly remove = output<void>();

  private readonly textEl = viewChild.required<ElementRef<HTMLElement>>('textEl');
  /** The chip's text, kept up to date (a renamed recipient). */
  protected readonly text = signal('');

  constructor() {
    let observer: MutationObserver | null = null;
    afterNextRender(() => {
      const el = this.textEl().nativeElement;
      const read = () => this.text.set(oporTextOf(el));
      read();
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(read);
      observer.observe(el, { childList: true, characterData: true, subtree: true });
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/**
 * ChipGroup: a row of chips that pick what a list shows, with one Tab stop (`role="toolbar"`): the arrows move between
 * the chips. The chips wrap onto more lines when they do not fit.
 *
 * - Named by `label`; `isLabelVisible` writes it before the chips (and names the group with it). `labelledBy` points
 *   at a title of your own instead.
 *
 * ```html
 * <opor-chip-group label="Reason" isLabelVisible>
 *   <button opor-chip [selected]="v === 'all'" (click)="v = 'all'">All</button>
 * </opor-chip-group>
 * ```
 */
@Component({
  selector: 'opor-chip-group',
  exportAs: 'oporChipGroup',
  hostDirectives: [{ directive: OporChipGroupPrimitive, inputs: ['label', 'labelledBy'] }],
  template: `
    @if (isLabelVisible() && group.label()) {
      <span class="label" [id]="labelId">{{ group.label() }}</span>
    }
    <ng-content />
  `,
  styleUrl: './chip-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-chip-group' },
})
export class OporChipGroup {
  /** Writes the label before the chips. */
  readonly isLabelVisible = input(false, { transform: booleanAttribute });

  protected readonly group = inject(OporChipGroupPrimitive);
  protected readonly labelId = `${oporId('opor-chip-group')}-label`;

  constructor() {
    this.group.useLabelId(() => (this.isLabelVisible() && this.group.label() ? this.labelId : null));
  }
}
