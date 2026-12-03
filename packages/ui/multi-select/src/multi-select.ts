import { ChangeDetectionStrategy, Component, type TemplateRef, ViewEncapsulation, booleanAttribute, computed, inject, input, viewChild } from '@angular/core';
import { oporFormat } from '@opor/primitives/core';
import { OporFieldPrimitive } from '@opor/primitives/field';
import {
  OPOR_MULTI_SELECT_ALL,
  OporMultiSelectOptionPrimitive,
  OporMultiSelectPanelPrimitive,
  OporMultiSelectPrimitive,
  OporMultiSelectTriggerPrimitive,
} from '@opor/primitives/multi-select';
import { OporIcon } from '@opor/ui/internal';
import { OporSearchInput } from '@opor/ui/search-input';

/** Height 24, 28, 32 (default) or 36px: the field sizes, as Select and Input. */
export type OporMultiSelectSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * MultiSelect: pick any number of values from a list, or All ("Schemas: CORE, BATCH +2"). A button that opens a small
 * dialog under it with a search field and a checkbox per option, plus "All". Behaviour in OporMultiSelectPrimitive.
 *
 * - `options`: strings, numbers or `{ value, label, disabled?, hint? }`. The value is the list of ticked values; an
 *   empty list means All (no filter). A form control: `[(value)]`, `formControlName` or `ngModel`.
 * - Name it: inside a Field the label names it; elsewhere `label` ("Schemas"). `unit` names the options ("schemas") in
 *   the search field and the count beside All; `allLabel` changes "All".
 * - `[(isOpen)]` is the state of the panel. Escape, a click outside and Tab out close it.
 * - `size`: `md` by default (32px), `sm` for toolbars. `isMono` for identifiers. It is as wide as its container allows;
 *   the panel is at least as wide as the button.
 *
 * ```html
 * <opor-field label="Schemas"><opor-multi-select [options]="schemas" unit="schemas" [(value)]="picked" /></opor-field>
 * ```
 */
@Component({
  selector: 'opor-multi-select',
  exportAs: 'oporMultiSelect',
  imports: [OporIcon, OporSearchInput, OporMultiSelectTriggerPrimitive, OporMultiSelectPanelPrimitive, OporMultiSelectOptionPrimitive],
  // The Field around it names the button through this component: the search field inside must not register with it
  viewProviders: [{ provide: OporFieldPrimitive, useValue: null }],
  hostDirectives: [
    {
      directive: OporMultiSelectPrimitive,
      inputs: ['options', 'value', 'compareWith', 'disabled', 'label', 'labelledBy', 'isInvalid', 'id', 'describedBy', 'unit', 'allLabel', 'isOpen'],
      outputs: ['valueChange', 'isOpenChange'],
    },
  ],
  template: `
    <button class="trigger" oporMultiSelectTriggerPrimitive>
      <span class="text" [class.value]="!ms.isAll()" [id]="ms.valueId" [attr.lang]="ms.isAll() ? ms.allLang() : null">{{ ms.text() }}</span>
      <svg opor-icon name="chevron-down" class="chevron"></svg>
    </button>
    <ng-template #panel>
      <div class="panel" oporMultiSelectPanelPrimitive [attr.data-mono]="isMono() ? '' : null" [style.min-width.px]="ms.minWidth()">
        <opor-search-input
          class="search"
          size="sm"
          [label]="ms.searchLabel()"
          [resultCount]="ms.query() ? ms.filtered().length : undefined"
          [value]="ms.query()"
          (valueChange)="ms.query.set($event)"
        />
        <div class="options" role="group" [attr.aria-label]="ms.unitText()">
          @if (!ms.query()) {
            <button class="option opor-multi-select-option all" [oporMultiSelectOptionPrimitive]="all" [attr.aria-describedby]="ms.allDescriptionId">
              <span class="box" aria-hidden="true"><svg opor-icon name="check" class="check"></svg></span>
              <span class="label" [attr.lang]="ms.allLang()">{{ ms.allText() }}</span>
              <span class="hint">{{ ms.countText() }}</span>
            </button>
            <span hidden [id]="ms.allDescriptionId" [attr.lang]="ms.langAttribute()">{{ ms.messages().allDescription }}</span>
          }
          @for (o of ms.filtered(); track o.index) {
            <button class="option opor-multi-select-option" [oporMultiSelectOptionPrimitive]="o.index">
              <span class="box" aria-hidden="true"><svg opor-icon name="check" class="check"></svg></span>
              <span class="label value">{{ o.label }}</span>
              @if (o.hint) {
                <span class="hint">{{ o.hint }}</span>
              }
            </button>
          } @empty {
            <p class="empty" [attr.lang]="ms.langAttribute()">{{ noMatches() }}</p>
          }
        </div>
      </div>
    </ng-template>
  `,
  styleUrl: './multi-select.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-multi-select',
    '[attr.data-size]': 'size()',
    '[attr.data-mono]': 'isMono() ? "" : null',
  },
})
export class OporMultiSelect<T = string> {
  readonly size = input<OporMultiSelectSize>('md');
  /** Monospace values: identifiers, schemas. */
  readonly isMono = input(false, { transform: booleanAttribute });

  protected readonly ms = inject<OporMultiSelectPrimitive<T>>(OporMultiSelectPrimitive);
  protected readonly all = OPOR_MULTI_SELECT_ALL;
  protected readonly noMatches = computed(() => oporFormat(this.ms.searchMessages().noMatches, { query: this.ms.query().trim() }));
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  constructor() {
    this.ms.useTemplate(() => this.panel());
  }

  /** Moves focus to the button. */
  focus(): void {
    this.ms.focus();
  }
}
