import { Directive, ElementRef, booleanAttribute, computed, effect, inject, input } from '@angular/core';
import { oporDevWarn } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_HEALTH_LIGHT_MESSAGES } from './messages';

/** The verdict: ok (green, bottom lamp), warning (amber, middle), critical (red, top), unknown (no lamp lit). */
export type OporHealthState = 'ok' | 'warning' | 'critical' | 'unknown';

const STATES: readonly OporHealthState[] = ['ok', 'warning', 'critical', 'unknown'];

/**
 * Headless health light: the verdict of a whole thing (a database, the home) as a traffic light. No template, no
 * styles.
 *
 * Colour never says the state alone: the lit lamp's position says it too, and the state is always in words.
 * - By default the host is an image named by the verdict (`role="img"`, "Healthy", "At risk", "Critical", "No data
 *   yet" from OporI18n, or `label`).
 * - `hasVisibleLabel`: the component writes `text()` next to the light, and the host is no longer an image (the text
 *   names it).
 * - `isDecorative`: the same words are already written beside it (the heading of the page): screen readers skip it.
 *
 * `litState()` is the state to draw (an unknown value draws as `unknown`, with a warning in development).
 */
@Directive({
  selector: '[oporHealthLightPrimitive]',
  exportAs: 'oporHealthLightPrimitive',
  host: {
    '[attr.role]': 'isImage() ? "img" : null',
    '[attr.aria-label]': 'isImage() ? text() : null',
    '[attr.lang]': 'isImage() ? langAttribute() : null',
    '[attr.aria-hidden]': 'isDecorative() ? "true" : null',
    '[attr.data-state]': 'litState()',
  },
})
export class OporHealthLightPrimitive {
  readonly state = input<OporHealthState>('unknown');
  /** The verdict in words. Default: the state's name, in the language of OporI18n. */
  readonly label = input<string | null | undefined>(undefined);
  /** Writes the verdict next to the light. */
  readonly hasVisibleLabel = input(false, { transform: booleanAttribute });
  /** The verdict is already written beside it: screen readers skip the light. */
  readonly isDecorative = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The state drawn: `state`, or `unknown` for a value that is not a state. */
  readonly litState = computed<OporHealthState>(() => (STATES.includes(this.state()) ? this.state() : 'unknown'));
  /** The verdict in words. */
  readonly text = computed(() => this.label()?.trim() || this.i18n.messages()[OPOR_HEALTH_LIGHT_MESSAGES][this.litState()]);
  /** `lang` for the verdict, only when it is the library's string in another language than the page's. */
  readonly langAttribute = computed(() => (this.label()?.trim() ? null : this.i18n.langAttribute()));
  /** The visible label is shown (and not hidden by `isDecorative`). */
  readonly showsLabel = computed(() => this.hasVisibleLabel() && !this.isDecorative());
  protected readonly isImage = computed(() => !this.isDecorative() && !this.hasVisibleLabel());

  constructor() {
    effect(() => {
      const state = this.state();
      if (!STATES.includes(state)) oporDevWarn(`A HealthLight state is ok, warning, critical or unknown (got "${state}").`, this.host);
    });
  }
}
