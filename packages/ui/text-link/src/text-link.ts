import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { OporTextLinkPrimitive } from '@opor/primitives/text-link';
import { OporIcon } from '@opor/ui/internal';

/** `inherit`: the colour and weight around it. `accent`: the accent colour. Both are underlined. */
export type OporTextLinkVariant = 'inherit' | 'accent';
/** `md` keeps the font size around it; `sm` is the small text size. */
export type OporTextLinkSize = 'md' | 'sm';

/**
 * TextLink: an action that reads as text, on a native `<button>` or `<a href>`.
 *
 * - Always underlined (the underline says "link", not the colour); the line darkens on hover.
 * - `variant="inherit"` (default): the colour and weight around it. Only for the main control of
 *   a clickable row or card, where the row itself shows it can be clicked (a clickable Table uses it). Add
 *   `hasStopPropagation` when the row also listens to clicks.
 * - `variant="accent"`: the accent colour, for a secondary action in running text.
 * - `size`: `md` keeps the font size around it, `sm` is the small text.
 * - `[slot=icon-start]` and `[slot=icon-end]`: icons before and after the text (decoration).
 * - On an `<a>`, `isExternal` opens a new tab: an arrow after the text, and hidden text that says so.
 *
 * ```html
 * <a opor-text-link variant="accent" href="https://docs.example.com" isExternal>View the instructions</a>
 * <button opor-text-link (click)="open(row)">PROD_ACME_01</button>
 * ```
 */
@Component({
  imports: [OporIcon],
  selector: 'button[opor-text-link], a[opor-text-link]',
  exportAs: 'oporTextLink',
  hostDirectives: [{ directive: OporTextLinkPrimitive, inputs: ['isExternal', 'hasStopPropagation'] }],
  template: `
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <span class="text"><ng-content /></span>
    <span class="slot" data-opor-own aria-hidden="true">
      <ng-content select="[slot=icon-end]" />
      @if (link.opensNewTab()) {
        <svg class="external" opor-icon name="external-link"></svg>
      }
    </span>
    @if (link.opensNewTab()) {
      <span class="opor-visually-hidden" [attr.lang]="link.langAttribute()"> {{ link.newTabText() }}</span>
    }
  `,
  styleUrl: './text-link.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-text-link',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
  },
})
export class OporTextLink {
  readonly variant = input<OporTextLinkVariant>('inherit');
  readonly size = input<OporTextLinkSize>('md');

  protected readonly link = inject(OporTextLinkPrimitive);
}
