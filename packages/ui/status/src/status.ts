import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, inject, input } from '@angular/core';
import { OPOR_TONES, type OporTone, oporDevWarn, oporWarnUnknownTone } from '@opor/primitives/core';
import { oporTextOf } from '@opor/ui/internal';

/**
 * The tone of a state: green ok, amber needs attention, red broken, violet the agent or AI, blue informative, neutral
 * idle (paused, no data). The same tones as Badge.
 */
export type OporStatusTone = OporTone;
/** md is 7px (the default), sm 6px for dense rows. */
export type OporStatusDotSize = 'sm' | 'md';

/**
 * StatusDot: a dot in the colour of a state; `isPulsing` while something runs. `size="sm"` (6px) for dense rows.
 *
 * Colour alone never says the state. Use it next to a text that says it (or inside Status, Badge): the dot is then
 * decoration and hidden from screen readers. Do not use it alone where the state matters: a dot is too small to point
 * at and most people will not hover it. When there is truly no room for text, give it a `label` ("Running"): it is
 * then an image with that name, and the label shows as a native tooltip (`title`) on hover.
 *
 * ```html
 * <opor-status-dot tone="green" isPulsing label="Running" />
 * ```
 */
@Component({
  selector: 'opor-status-dot',
  exportAs: 'oporStatusDot',
  template: '',
  styleUrl: './status-dot.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-status-dot',
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
    '[attr.data-pulsing]': 'isPulsing() ? "" : null',
    '[attr.role]': 'name() ? "img" : null',
    '[attr.aria-label]': 'name()',
    '[attr.title]': 'name()',
    '[attr.aria-hidden]': 'name() ? null : "true"',
  },
})
export class OporStatusDot {
  readonly tone = input<OporStatusTone>('neutral');
  /** Pulses while something runs (still, with reduced motion). */
  readonly isPulsing = input(false, { transform: booleanAttribute });
  readonly size = input<OporStatusDotSize>('md');
  /** Names the dot when no text next to it says the state. Without it the dot is decoration. */
  readonly label = input<string | null | undefined>(undefined);

  protected readonly name = computed(() => this.label()?.trim() || null);

  constructor() {
    oporWarnUnknownTone('A StatusDot', this.tone, OPOR_TONES);
  }
}

/**
 * Status: a live state written in text with a dot ("In use", "Failed"). The text is the default slot and is required:
 * the dot repeats it in colour, it never replaces it. Tone defaults to neutral.
 *
 * ```html
 * <opor-status tone="amber">Source not loaded</opor-status>
 * ```
 */
@Component({
  selector: 'opor-status',
  exportAs: 'oporStatus',
  imports: [OporStatusDot],
  template: `<opor-status-dot data-opor-own [tone]="tone()" [isPulsing]="isPulsing()" /><span class="text"><ng-content /></span>`,
  styleUrl: './status.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-status',
    '[attr.data-tone]': 'tone()',
  },
})
export class OporStatus {
  readonly tone = input<OporStatusTone>('neutral');
  /** The dot pulses while something runs ("Running"). */
  readonly isPulsing = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    oporWarnUnknownTone('A Status', this.tone, OPOR_TONES);
    afterNextRender(() => {
      if (!oporTextOf(this.host)) oporDevWarn('A Status says its state in words: put the text inside it ("In use"). The dot alone is colour only.', this.host);
    });
  }
}
