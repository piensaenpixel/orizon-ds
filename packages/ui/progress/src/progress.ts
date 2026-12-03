import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { oporOptionalNumber, oporWarnUnknownTone, type OporTone } from '@opor/primitives/core';
import { OporBarPrimitive, OporMeterPrimitive, OporProgressBarPrimitive } from '@opor/primitives/progress';
import { oporCssLength } from '@opor/ui/internal';

/** The fill: neutral (ink, the default), green, amber, red, violet (the agent), blue (detections and data). */
export type OporProgressTone = OporTone;
/** md (6px, the default) or sm (4px). */
export type OporProgressSize = 'md' | 'sm';

const TONES: readonly OporProgressTone[] = ['neutral', 'green', 'amber', 'red', 'violet', 'blue'];
const PRIMITIVE_INPUTS = ['value', 'min', 'max', 'label', 'labelledBy', 'isLabelVisible', 'valueText', 'isDecorative'];

/**
 * The look ProgressBar and Meter share.
 * - `isLabelVisible` writes the label; `isValueVisible` writes the value (`valueText`, else the percentage).
 * - `isInline` puts label, bar and value on one row; `labelWidth` fixes the label column (a CSS length, or a number in
 *   px), so the bars of a list line up.
 * - `segments` draws that many separate pieces instead of one bar (the stage of an initiative), on one row.
 * - `tone` (neutral by default) and `size` (`md` 6px, `sm` 4px). `isMono` writes the label in mono.
 * - The track ends in a 3:1 mark so you can see where it ends; `hasEndMark=false` drops it, only when the value is
 *   written next to the bar.
 * - `mark`: a value on the same scale drawn as a tick across the track (the peers' average). Decoration: say it in
 *   words too.
 */
@Directive()
abstract class OporBarBase {
  readonly isValueVisible = input(false, { transform: booleanAttribute });
  readonly isInline = input(false, { transform: booleanAttribute });
  readonly labelWidth = input<string | number | null | undefined>(undefined);
  readonly segments = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  readonly tone = input<OporProgressTone>('neutral');
  readonly size = input<OporProgressSize>('md');
  readonly isMono = input(false, { transform: booleanAttribute });
  readonly hasEndMark = input(true, { transform: booleanAttribute });
  readonly mark = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });

  protected abstract readonly bar: OporBarPrimitive;

  protected readonly toneName = computed<OporProgressTone>(() => (TONES.includes(this.tone()) ? this.tone() : 'neutral'));
  protected readonly segmentCount = computed(() => Math.max(0, Math.round(this.segments() ?? 0)));
  protected readonly isRow = computed(() => this.isInline() || this.segmentCount() > 0);
  protected readonly segmentList = computed(() => {
    const n = this.segmentCount();
    const on = Math.round(this.bar.fraction() * n);
    return Array.from({ length: n }, (_, i) => i < on);
  });
  protected readonly markPercent = computed(() => {
    const mark = this.mark();
    if (mark === undefined || !Number.isFinite(mark) || this.segmentCount()) return null;
    const span = this.bar.max() - this.bar.min() || 1;
    return Math.min(1, Math.max(0, (mark - this.bar.min()) / span)) * 100;
  });
  protected readonly labelStyle = computed(() => (this.isRow() ? oporCssLength(this.labelWidth()) : null));
  protected readonly showsLabel = computed(() => this.bar.isLabelVisible() && !!this.bar.label()?.trim());
  protected readonly showsValue = computed(() => this.isValueVisible() && !!this.bar.text());

  constructor() {
    oporWarnUnknownTone('A ProgressBar or Meter', this.tone, TONES);
  }
}

const TEMPLATE = `
  @if (!isRow() && (showsLabel() || showsValue())) {
    <span class="head">
      @if (showsLabel()) {
        <span class="label" [id]="bar.labelId">{{ bar.label() }}</span>
      }
      @if (showsValue()) {
        <span class="value" data-opor-own [attr.lang]="bar.langAttribute()">{{ bar.text() }}</span>
      }
    </span>
  }
  @if (isRow() && showsLabel()) {
    <span class="label" [id]="bar.labelId" [style.width]="labelStyle()">{{ bar.label() }}</span>
  }
  <span class="rail" data-opor-own>
    <span class="track" [attr.data-segments]="segmentCount() ? '' : null" [attr.data-end]="hasEndMark() && !segmentCount() ? '' : null">
      @if (segmentCount()) {
        @for (on of segmentList(); track $index) {
          <span class="segment" [attr.data-on]="on ? '' : null"></span>
        }
      } @else {
        <span class="fill" [style.transform]="bar.isIndeterminate() ? null : 'scaleX(' + bar.fraction() + ')'"></span>
      }
    </span>
    @if (markPercent() !== null) {
      <span class="tick" [style.inset-inline-start.%]="markPercent()"></span>
    }
  </span>
  @if (isRow() && showsValue()) {
    <span class="value" data-opor-own [attr.lang]="bar.langAttribute()">{{ bar.text() }}</span>
  }
`;

const HOST = {
  class: 'opor-progress',
  '[attr.data-tone]': 'toneName()',
  '[attr.data-size]': 'size()',
  '[attr.data-inline]': 'isInline() ? "" : null',
  '[attr.data-segmented]': 'segmentCount() ? "" : null',
  '[attr.data-mono]': 'isMono() ? "" : null',
};

/**
 * ProgressBar: how far a task has got (a load, an analysis, the stage of an initiative). `role="progressbar"` on the
 * host, named by `label` (on screen with `isLabelVisible`) or `labelledBy`. `[value]="null"` when there is no way to
 * tell how far it is: a sliding fill, no aria-valuenow; reduced motion stops it. See `OporBarBase` for the look.
 *
 * ```html
 * <opor-progress-bar label="Analyzing history" isLabelVisible isValueVisible [value]="3" [max]="7" valueText="3 of 7 steps" />
 * ```
 */
@Component({
  selector: 'opor-progress-bar',
  exportAs: 'oporProgressBar',
  hostDirectives: [{ directive: OporProgressBarPrimitive, inputs: PRIMITIVE_INPUTS }],
  template: TEMPLATE,
  styleUrl: './progress.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
})
export class OporProgressBar extends OporBarBase {
  protected readonly bar = inject(OporProgressBarPrimitive);
}

/**
 * Meter: how much of something there is, not a task that advances (CPU share, detections in use). `role="meter"`. It
 * is never indeterminate: a null value reads as the minimum. `isDecorative` when the number is already written next to
 * it. Same look and inputs as ProgressBar.
 *
 * ```html
 * <opor-meter label="CPU" isLabelVisible isValueVisible isInline [value]="64" tone="violet" />
 * ```
 */
@Component({
  selector: 'opor-meter',
  exportAs: 'oporMeter',
  hostDirectives: [{ directive: OporMeterPrimitive, inputs: PRIMITIVE_INPUTS }],
  template: TEMPLATE,
  styleUrl: './progress.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
})
export class OporMeter extends OporBarBase {
  protected readonly bar = inject(OporMeterPrimitive);
}
