import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, numberAttribute } from '@angular/core';
import { oporDevWarn, oporFormat, oporId, oporIdList } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_PROGRESS_MESSAGES } from './messages';

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * What ProgressBar and Meter share: the role, the value and how it is named and said. No template, no styles.
 *
 * - The host is the element with the role (`progressbar` or `meter`), with `aria-valuenow`, `aria-valuemin`,
 *   `aria-valuemax` and `aria-valuetext`. Its content is presentational: the UI draws the label and the value inside it
 *   and names the host with them.
 * - `label` names it: with `isLabelVisible` the host points at the visible label (`aria-labelledby` to `labelId`),
 *   otherwise it is the `aria-label`. `labelledBy` (ids) names it by other elements instead. It warns in development
 *   when nothing names it and it is not decorative.
 * - `valueText` is what is said and shown as the value ("3 of 7 steps"); without it, the percentage, in the language
 *   of OporI18n ("43%", "43 %").
 * - `isDecorative`: the number is already written next to it, so it is hidden from screen readers (no role).
 * - `min` and `max` (0 and 100); the value is clamped into them.
 */
@Directive()
export abstract class OporBarPrimitive {
  /** The role on the host. */
  abstract readonly role: 'progressbar' | 'meter';
  protected abstract readonly canBeIndeterminate: boolean;

  readonly value = input<number | null, unknown>(0, { transform: (v: unknown) => (v === null ? null : numberAttribute(v, 0)) });
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  /** Names it: on screen with `isLabelVisible`, else as aria-label. */
  readonly label = input<string | null | undefined>(undefined);
  /** The ids of the elements that name it, instead of `label`. */
  readonly labelledBy = input<string | null | undefined>(undefined);
  /** Writes the label on screen, and names the bar with it. */
  readonly isLabelVisible = input(false, { transform: booleanAttribute });
  /** What is said and shown as the value. Default: the percentage. */
  readonly valueText = input<string | null | undefined>(undefined);
  /** Hidden from screen readers: the number is already written next to it. */
  readonly isDecorative = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The id the UI puts on the visible label. */
  readonly labelId = oporId('opor-progress-label');
  /** `lang` for a value text from the library (the percentage), only when it differs from the page's. */
  readonly langAttribute = computed(() => (this.valueText()?.trim() ? null : this.i18n.langAttribute()));

  /** No way to tell how far it is: a null value on a ProgressBar. */
  readonly isIndeterminate = computed(() => this.canBeIndeterminate && this.value() === null);
  /** The value clamped into min and max, or null while indeterminate. */
  readonly now = computed(() => {
    if (this.isIndeterminate()) return null;
    const max = Math.max(this.min(), this.max());
    return Math.min(max, Math.max(this.min(), this.value() ?? this.min()));
  });
  /** How full it is, 0 to 1. */
  readonly fraction = computed(() => {
    const now = this.now();
    if (now === null) return 0;
    return clamp01((now - this.min()) / (this.max() - this.min() || 1));
  });
  /** What is said and shown as the value, or null while indeterminate without a `valueText`. */
  readonly text = computed(() => {
    const own = this.valueText()?.trim();
    if (own) return own;
    if (this.isIndeterminate()) return null;
    return oporFormat(this.i18n.messages()[OPOR_PROGRESS_MESSAGES].percent, { value: Math.round(this.fraction() * 100) });
  });

  protected readonly ariaLabelledBy = computed(() => {
    if (this.isDecorative()) return null;
    return oporIdList(this.labelledBy()) ?? (this.isLabelVisible() && this.label()?.trim() ? this.labelId : null);
  });
  protected readonly ariaLabel = computed(() => (this.isDecorative() || this.ariaLabelledBy() ? null : this.label()?.trim() || null));

  constructor() {
    afterNextRender(() => {
      const named = this.label()?.trim() || this.labelledBy()?.trim() || this.host.hasAttribute('aria-label') || this.host.hasAttribute('aria-labelledby');
      if (!this.isDecorative() && !named) {
        oporDevWarn(`A ${this.role} has no name: give it label or labelledBy, or make it isDecorative.`, this.host);
      }
    });
  }
}

const HOST = {
  '[attr.role]': 'isDecorative() ? null : role',
  '[attr.aria-hidden]': 'isDecorative() ? "true" : null',
  '[attr.aria-label]': 'ariaLabel()',
  '[attr.aria-labelledby]': 'ariaLabelledBy()',
  '[attr.aria-valuenow]': 'isDecorative() ? null : now()',
  '[attr.aria-valuemin]': 'isDecorative() ? null : min()',
  '[attr.aria-valuemax]': 'isDecorative() ? null : max()',
  '[attr.aria-valuetext]': 'isDecorative() ? null : text()',
  '[attr.data-indeterminate]': 'isIndeterminate() ? "" : null',
};

/**
 * Headless ProgressBar: how far a task has got. `role="progressbar"`. `[value]="null"` when there is no way to tell
 * (indeterminate: no aria-valuenow, no value text unless `valueText`).
 *
 * ```html
 * <div oporProgressBarPrimitive label="Analyzing history" [value]="3" [max]="7" valueText="3 of 7 steps"></div>
 * ```
 */
@Directive({ selector: '[oporProgressBarPrimitive]', exportAs: 'oporProgressBarPrimitive', host: HOST })
export class OporProgressBarPrimitive extends OporBarPrimitive {
  readonly role = 'progressbar' as const;
  protected readonly canBeIndeterminate = true;
}

/**
 * Headless Meter: how much of something there is, not a task that advances (CPU share, detections in use).
 * `role="meter"`. It is never indeterminate: a null value reads as the minimum.
 */
@Directive({ selector: '[oporMeterPrimitive]', exportAs: 'oporMeterPrimitive', host: HOST })
export class OporMeterPrimitive extends OporBarPrimitive {
  readonly role = 'meter' as const;
  protected readonly canBeIndeterminate = false;
}
