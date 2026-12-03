import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { OPOR_TONES, type OporTone, oporWarnUnknownTone } from '@opor/primitives/core';
import { OporStatusDot } from '@opor/ui/status';

/** neutral (the default), green ok, amber needs attention, red broken, violet the agent or AI, blue informative. */
export type OporBadgeTone = OporTone;

/**
 * Badge: a short label (a state, a type, a pack). Static text: no behaviour, no focus.
 *
 * - The tone carries the meaning, the text says it. `hasDot` adds a status dot in the same tone (decoration).
 * - `[slot=icon-start]`: a 12px icon before the text (decoration).
 * - `isMono` for identifiers.
 * - The wash is always opaque (on the surface colour), so the text keeps 4.5:1 on the page, a card, a Callout or a
 *   canvas. `isFloating` adds a ring in its tone, for a badge over an edge or a canvas (the page positions it).
 *
 * ```html
 * <opor-badge tone="green" hasDot>Running</opor-badge>
 * ```
 */
@Component({
  selector: 'opor-badge',
  exportAs: 'oporBadge',
  imports: [OporStatusDot],
  template: `
    @if (hasDot()) {
      <opor-status-dot data-opor-own [tone]="tone()" />
    }
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <ng-content />
  `,
  styleUrl: './badge.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-badge',
    '[attr.data-tone]': 'tone()',
    '[attr.data-mono]': 'isMono() ? "" : null',
    '[attr.data-floating]': 'isFloating() ? "" : null',
  },
})
export class OporBadge {
  readonly tone = input<OporBadgeTone>('neutral');
  /** Monospaced, for identifiers. */
  readonly isMono = input(false, { transform: booleanAttribute });
  /** A status dot in the badge's tone before the text. */
  readonly hasDot = input(false, { transform: booleanAttribute });
  /** A ring in its tone, for a badge over an edge or a canvas. */
  readonly isFloating = input(false, { transform: booleanAttribute });

  constructor() {
    oporWarnUnknownTone('A Badge', this.tone, OPOR_TONES);
  }
}
