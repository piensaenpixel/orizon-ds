import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, computed, inject, input, numberAttribute, viewChild } from '@angular/core';
import { oporId, oporIdList } from '@opor/primitives/core';
import { OporOptionGroupPrimitive, OporOptionPrimitive } from '@opor/primitives/option';
import { oporHasContent } from '@opor/ui/internal';

/** How many columns the group lays its options out in. */
export type OporOptionGroupColumns = 1 | 2 | 3 | 4;

/**
 * Option: a card you pick, for a choice that needs a line of explanation (where the database runs, how to start a
 * workflow). On a native `<button>`.
 *
 * - The default slot is its name; `[slot=description]` a line under it; `[slot=icon-start]` an icon before the name
 *   (decoration); `[slot=corner]` a badge in the top corner ("Soon"). In a group the radio is named by its name and
 *   described by the line and the badge; on its own the toggle is named by all its text.
 * - Inside an `opor-option-group` it is a radio with a `value`. On its own it is a toggle button: `selected` sets
 *   `aria-pressed` (handle the click yourself).
 * - `disabled`: native, out of the tab order and skipped by the arrows.
 * - The selected card has a full ink ring (never a bar on its start side).
 *
 * ```html
 * <button opor-option value="cloud">Oracle Cloud<span slot="description">Autonomous Database or a VM in OCI</span></button>
 * ```
 */
@Component({
  selector: 'button[opor-option]',
  exportAs: 'oporOption',
  hostDirectives: [{ directive: OporOptionPrimitive, inputs: ['value', 'selected', 'disabled'] }],
  template: `
    <span class="title" [id]="titleId">
      <span class="slot slot-icon" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
      <ng-content />
    </span>
    <span #description class="description" [id]="descriptionId"><ng-content select="[slot=description]" /></span>
    <span #corner class="corner" [id]="cornerId"><ng-content select="[slot=corner]" /></span>
  `,
  styleUrl: './option.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-option',
    // In a group the radio is named by its name and described by its line and badge. On its own the toggle keeps the
    // name from its content: its visible text must be part of its name (WCAG 2.5.3)
    '[attr.aria-labelledby]': 'primitive.group ? titleId : null',
    '[attr.aria-describedby]': 'primitive.group ? describedBy() : null',
    '[attr.data-has-corner]': 'hasCorner() ? "" : null',
  },
})
export class OporOption {
  protected readonly primitive = inject(OporOptionPrimitive);
  private readonly id = oporId('opor-option');
  protected readonly titleId = `${this.id}-title`;
  protected readonly descriptionId = `${this.id}-description`;
  protected readonly cornerId = `${this.id}-corner`;

  private readonly descriptionEl = viewChild.required<ElementRef<HTMLElement>>('description');
  private readonly cornerEl = viewChild.required<ElementRef<HTMLElement>>('corner');
  private readonly hasDescription = oporHasContent(() => this.descriptionEl().nativeElement);
  protected readonly hasCorner = oporHasContent(() => this.cornerEl().nativeElement);

  /** Described by its line and by the corner badge, when it has them. */
  protected readonly describedBy = computed(() =>
    oporIdList(this.hasDescription() && this.descriptionId, this.hasCorner() && this.cornerId),
  );
}

/**
 * OptionGroup: option cards to pick one of a few choices. A radio group named by `label` (or `aria-labelledby`): one
 * Tab stop on the selected option (or the first enabled one); the arrows move and select, following the reading
 * direction. A form control: `[(value)]`, `formControlName` or `ngModel`. `columns` lays the cards out in 1 to 4
 * columns (1 by default).
 *
 * ```html
 * <opor-option-group label="Where does it run?" columns="3" [(value)]="where">
 *   <button opor-option value="cloud">Oracle Cloud<span slot="description">Autonomous Database or a VM in OCI</span></button>
 *   <button opor-option value="onprem">On-premises<span slot="description">Your own data center</span></button>
 * </opor-option-group>
 * ```
 */
@Component({
  selector: 'opor-option-group',
  exportAs: 'oporOptionGroup',
  hostDirectives: [
    {
      directive: OporOptionGroupPrimitive,
      inputs: ['value', 'label', 'labelledBy', 'disabled', 'compareWith', 'isRequired', 'isInvalid', 'id', 'describedBy'],
      outputs: ['valueChange'],
    },
  ],
  template: `<ng-content />`,
  styleUrl: './option-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-option-group',
    '[style.--_columns]': 'columns()',
  },
})
export class OporOptionGroup {
  readonly columns = input<OporOptionGroupColumns, unknown>(1, {
    transform: (value: unknown) => Math.min(4, Math.max(1, Math.round(numberAttribute(value, 1)))) as OporOptionGroupColumns,
  });

  protected readonly primitive = inject(OporOptionGroupPrimitive);
}
