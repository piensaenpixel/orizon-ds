import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, booleanAttribute, computed, inject, input, viewChild } from '@angular/core';
import { OporCalloutPrimitive } from '@opor/primitives/callout';
import { oporWarnUnknownTone } from '@opor/primitives/core';
import { OporIconButton } from '@opor/ui/icon-button';
import { oporHasContent, OporIcon, type OporIconName } from '@opor/ui/internal';

/**
 * A message names its intent, not a colour: info (the default), warning, success, danger. Labels and states (Badge,
 * Status, Toast) use the colour names of `OporTone` instead.
 */
export type OporCalloutTone = 'info' | 'warning' | 'success' | 'danger';
const CALLOUT_TONES: readonly OporCalloutTone[] = ['info', 'warning', 'success', 'danger'];
const CALLOUT_ICONS: Record<OporCalloutTone, OporIconName> = { info: 'info', warning: 'warning', success: 'circle-check', danger: 'octagon-alert' };
/** md (the default) or sm, denser, for panels. */
export type OporCalloutSize = 'sm' | 'md';

/**
 * Callout: the one banner. Four tones, no neutral: `info` (context), `warning` (needs attention), `success` (it went
 * well), `danger` (something is broken). Each tone brings its icon; `[slot=icon-start]` replaces it.
 *
 * - Anatomy: icon, optional `title`, the text (the default slot) and an optional action in `[slot=actions]` (a
 *   secondary Button `size="sm"` or a Badge). No forms, fields or extra buttons in the text. Icon, first line and action
 *   line up on the first row; when the callout itself is narrow the action goes under the text.
 * - The tone is also said in hidden words before the text ("Warning:"), never by colour and icon alone.
 * - `isDismissible` adds an X ("Dismiss"; `dismissLabel` changes it) that emits `(dismiss)`; the page hides it. Focus
 *   then goes to `focusAfterDismiss` (an element or an id), else back to where it was before the callout.
 * - `size="sm"` for dense panels; `isFloating` for a notice over a canvas (the page places it).
 * - Live region: none by default. `live` (or `live="status"`) after something the person did; `live="alert"` only
 *   for a failure they caused. Keep the callout rendered and drive it with `isVisible`: when it appears after the first
 *   render the region says its title and text once.
 *
 * ```html
 * <opor-callout tone="danger" title="Last load failed">ORA-01017 on PROD_ACME_01.<button opor-button size="sm" slot="actions">Retry</button></opor-callout>
 * ```
 */
@Component({
  selector: 'opor-callout',
  exportAs: 'oporCallout',
  imports: [OporIconButton, OporIcon],
  hostDirectives: [
    {
      directive: OporCalloutPrimitive,
      inputs: ['isVisible', 'live', 'isDismissible', 'dismissLabel', 'focusAfterDismiss'],
      outputs: ['dismiss'],
    },
  ],
  template: `
    @if (primitive.liveRole(); as role) {
      <span class="opor-visually-hidden" data-opor-own [attr.role]="role"
        >@if (primitive.said()) {<span [attr.lang]="primitive.langAttribute()">{{ toneWord() }}:</span> {{ primitive.said() }}}</span
      >
    }
    @if (primitive.isVisible()) {
      <span class="icon" data-opor-own aria-hidden="true">
        <span #icon class="slot"><ng-content select="[slot=icon-start]" /></span>
        @if (!hasIcon()) {
          <svg class="tone-icon" stroke-width="2" opor-icon [name]="toneIcon()"></svg>
        }
      </span>
      <div class="main">
        <div class="body">
          <span class="opor-visually-hidden" [attr.lang]="primitive.langAttribute()">{{ toneWord() }}: </span>
          @if (title()) {
            <!-- A space, so the live region reads "Title Text" -->
            <b class="title">{{ title() }}</b>&ngsp;
          }
          <div class="text"><ng-content /></div>
        </div>
        <div #actions class="actions"><ng-content select="[slot=actions]" /></div>
      </div>
      @if (primitive.isDismissible()) {
        <div class="close" data-opor-own>
          <button opor-icon-button size="sm" class="dismiss" data-opor-own [label]="primitive.dismissName()" [attr.lang]="primitive.dismissLang()" (click)="primitive.requestDismiss()">
            <svg slot="icon" stroke-width="2" opor-icon name="x"></svg>
          </button>
        </div>
      }
    }
  `,
  styleUrl: './callout.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-callout',
    // `title` is the callout's heading, not a native tooltip
    '[attr.title]': 'null',
    '[attr.data-tone]': 'toneName()',
    '[attr.data-size]': 'size()',
    '[attr.data-floating]': 'isFloating() ? "" : null',
    '[attr.data-dismissible]': 'primitive.isDismissible() ? "" : null',
    '[attr.data-has-actions]': 'hasActions() ? "" : null',
  },
})
export class OporCallout {
  readonly tone = input<OporCalloutTone>('info');
  /** A bold first line. */
  readonly title = input<string | null | undefined>(undefined);
  readonly size = input<OporCalloutSize>('md');
  /** A notice over a canvas: opaque, lifted with a shadow, as wide as its text. The page places it. */
  readonly isFloating = input(false, { transform: booleanAttribute });

  protected readonly primitive = inject(OporCalloutPrimitive);
  /** The tone drawn: an unknown one warns in development and draws as info. */
  protected readonly toneName = computed<OporCalloutTone>(() => {
    const tone = this.tone();
    return CALLOUT_TONES.includes(tone) ? tone : 'info';
  });

  /** The tone's icon, when no `[slot=icon-start]` replaces it. */
  protected readonly toneIcon = computed<OporIconName>(() => CALLOUT_ICONS[this.toneName()]);

  /** The hidden word for the tone ("Warning"), said before the text. */
  protected readonly toneWord = computed(() => this.primitive.messages()[this.toneName()]);

  private readonly iconEl = viewChild<ElementRef<HTMLElement>>('icon');
  private readonly actionsEl = viewChild<ElementRef<HTMLElement>>('actions');
  protected readonly hasIcon = oporHasContent(() => this.iconEl()?.nativeElement);
  protected readonly hasActions = oporHasContent(() => this.actionsEl()?.nativeElement);
  constructor() {
    oporWarnUnknownTone('A Callout', this.tone, CALLOUT_TONES);
  }
}
