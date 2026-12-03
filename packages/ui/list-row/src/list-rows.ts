import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { OporListRowsPrimitive } from '@opor/primitives/list-row';

/** `plain` (default), `divided` (a hairline between rows, for a column or a card) or `boxed` (each row in its frame). */
export type OporListRowsVariant = 'plain' | 'divided' | 'boxed';

/**
 * ListRows: a list of ListRows (`role="list"`; each row is a list item). `label` names the list when nothing visible
 * does. `variant`: `plain` (default), `divided` or `boxed`.
 *
 * ```html
 * <opor-list-rows variant="divided" label="Databases">
 *   <opor-list-row title="ACME_PROD" description="Oracle 19c" href="#/databases/acme" />
 * </opor-list-rows>
 * ```
 */
@Component({
  selector: 'opor-list-rows',
  exportAs: 'oporListRows',
  hostDirectives: [{ directive: OporListRowsPrimitive, inputs: ['label'] }],
  template: '<ng-content />',
  styleUrl: './list-rows.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-list-rows',
    '[attr.data-variant]': 'variant()',
  },
})
export class OporListRows {
  readonly variant = input<OporListRowsVariant>('plain');
}
