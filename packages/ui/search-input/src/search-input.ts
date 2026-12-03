import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OporSearchInputClearPrimitive, OporSearchInputControlPrimitive, OporSearchInputPrimitive } from '@opor/primitives/search-input';
import { OporIconButton } from '@opor/ui/icon-button';
import { OPOR_FIELD_BUTTON_SIZE, OporIcon } from '@opor/ui/internal';

/** Height 24, 28, 32 (default) or 36px: the field sizes (--opor-size-field-*), shared with Input and Select. */
export type OporSearchInputSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * SearchInput: a search box (a magnifier, the field and, while there is text, a button that empties it). Behaviour in
 * OporSearchInputPrimitive.
 *
 * - Name it: inside a Field the label does; elsewhere `label` (else it is named "Search"). `placeholder` is "Search…"
 *   unless given.
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. Escape empties it; with nothing typed Escape goes on
 *   to what is around it.
 * - `resultCount`: how many results the text finds, announced to screen readers after the person types.
 * - `size`: `md` by default (32px); `xs`, `sm` (toolbars), `lg`. It is as wide as its container.
 *
 * ```html
 * <opor-search-input label="Search detections" [(value)]="query" [resultCount]="filtered().length" />
 * ```
 */
@Component({
  selector: 'opor-search-input',
  exportAs: 'oporSearchInput',
  imports: [OporIcon, OporIconButton, OporSearchInputControlPrimitive, OporSearchInputClearPrimitive],
  hostDirectives: [
    {
      directive: OporSearchInputPrimitive,
      inputs: ['value', 'placeholder', 'label', 'labelledBy', 'disabled', 'isInvalid', 'id', 'describedBy', 'resultCount'],
      outputs: ['valueChange'],
    },
  ],
  template: `
    <svg opor-icon name="search" class="icon" data-opor-own></svg>
    <input class="input" oporSearchInputControlPrimitive />
    @if (search.current() && !search.isInactive()) {
      <button
        opor-icon-button
        oporSearchInputClearPrimitive
        class="clear"
        data-opor-own
        [size]="buttonSize()"
        [label]="search.messages().clear"
        [hasTooltip]="false"
        [attr.lang]="search.langAttribute()"
      >
        <svg opor-icon name="x" slot="icon"></svg>
      </button>
    }
  `,
  styleUrl: './search-input.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-search-input',
    '[attr.data-size]': 'size()',
    '[attr.data-invalid]': 'search.isMarkedInvalid() ? "" : null',
  },
})
export class OporSearchInput {
  readonly size = input<OporSearchInputSize>('md');

  protected readonly search = inject(OporSearchInputPrimitive);
  protected readonly buttonSize = computed(() => OPOR_FIELD_BUTTON_SIZE[this.size()]);

  /** Moves focus to the field. */
  focus(): void {
    this.search.focus();
  }
}
