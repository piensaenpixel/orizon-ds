import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { OporSearchTriggerPrimitive } from '@opor/primitives/search-trigger';
import { OporIcon } from '@opor/ui/internal';
import { OporKbd } from '@opor/ui/kbd';

/** Height 48px (`md`, the search box of a home) or 40px (`sm`, a page header). */
export type OporSearchTriggerSize = 'sm' | 'md';

/**
 * SearchTrigger: a button dressed as a search box that opens the global search (a CommandPalette). It is not a field:
 * it opens a dialog where the person types (`aria-haspopup="dialog"`). Behaviour in OporSearchTriggerPrimitive.
 *
 * - `[controls]="palette"`: what it opens (any `OporOpenState`): it then carries aria-expanded, and aria-controls while
 *   it is open. Opening it is the page's, on `(click)`.
 * - `shortcut`: the page-wide key that clicks it, ⌘K on a Mac and Ctrl+K elsewhere by default (`null` for none). The
 *   keys show at the end (hidden from screen readers, which read aria-keyshortcuts).
 * - Its name is the text it shows (`placeholder`, "Search…" by default), or `label`.
 * - `size`: `md` 48px (default, the hero of a home) or `sm` 40px (a page header). It is as wide as its container.
 *
 * ```html
 * <button opor-search-trigger placeholder="Search for a detection or a SQL_ID" [controls]="palette" (click)="paletteOpen.set(true)"></button>
 * ```
 */
@Component({
  selector: 'button[opor-search-trigger]',
  exportAs: 'oporSearchTrigger',
  imports: [OporIcon, OporKbd],
  hostDirectives: [{ directive: OporSearchTriggerPrimitive, inputs: ['controls', 'placeholder', 'label', 'shortcut'] }],
  template: `
    <svg opor-icon name="search" class="icon" data-opor-own></svg>
    <span class="text" [attr.lang]="trigger.placeholder() ? null : trigger.langAttribute()">{{ trigger.placeholderText() }}</span>
    @if (trigger.shortcutKeys().length) {
      <span class="keys" data-opor-own aria-hidden="true">
        @for (k of trigger.shortcutKeys(); track $index) {
          <opor-kbd>{{ k }}</opor-kbd>
        }
      </span>
    }
  `,
  styleUrl: './search-trigger.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-search-trigger',
    '[attr.data-size]': 'size()',
  },
})
export class OporSearchTrigger {
  readonly size = input<OporSearchTriggerSize>('md');

  protected readonly trigger = inject(OporSearchTriggerPrimitive);
}
