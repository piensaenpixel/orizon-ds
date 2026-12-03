import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input, numberAttribute } from '@angular/core';
import {
  OPOR_VALUE_TONES,
  type OporChartFormat,
  type OporValueTone,
  oporIsSheet,
  oporValueFormatter,
  oporWarnToneWithoutLabel,
  oporWarnUnknownTone,
} from '@opor/primitives/core';

/** `tile`: a grey tile with the value on top (inside panels and cards). `card`: a card of its own (a page's KPI row). */
export type OporStatVariant = 'tile' | 'card';

/**
 * Stat: one number with what it counts ("12 open findings"). Static: no behaviour, no focus.
 *
 * - `variant="tile"` (default): a grey tile, the value on top and the label under it. `variant="card"`: a card of its
 *   own, the label on top, then the value and the sub line.
 * - `value` is a string or a number. A string is shown as it is ("31 ms", "Healthy"); a number goes through `format`,
 *   by default the locale's number format ("1,234.5"). `total` writes " / 40" after the value, formatted the same way.
 * - `tone` (`green | amber | red | neutral`, neutral by default) colours the value only. Colour alone says nothing to a
 *   screen reader: when the label does not already say it, pass `toneLabel` ("needs attention"), read after the value.
 * - `sub` is a line under it; `[slot=sub]` takes richer content there (a PeerCompare, a Status).
 * - `isText` is for a value in words ("Healthy", "No errors"): the sans face at a text size, not the KPI figure.
 *
 * ```html
 * <opor-stat [value]="12" label="Open findings" tone="amber" toneLabel="needs attention" />
 * ```
 */
@Component({
  selector: 'opor-stat',
  exportAs: 'oporStat',
  template: `
    @if (variant() === 'card') {
      <span class="label">{{ label() }}</span>
    }
    <span class="value" [attr.data-tone]="tone()"
      >{{ shown() }}@if (totalText() !== null) {<span class="total" data-opor-own> / {{ totalText() }}</span>}@if (toneLabel()) {<span
          class="opor-visually-hidden"
          >, {{ toneLabel() }}</span
        >}</span
    >
    @if (variant() !== 'card') {
      <span class="label">{{ label() }}</span>
    }
    @if (sub()) {
      <span class="sub">{{ sub() }}</span>
    }
    <span class="sub sub-slot"><ng-content select="[slot=sub]" /></span>
  `,
  styleUrl: './stat.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-stat',
    '[attr.data-variant]': 'variant()',
    '[attr.data-text]': 'isText() ? "" : null',
  },
})
export class OporStat {
  /** The value: a string is shown as it is, a number goes through `format`. */
  readonly value = input<string | number | null | undefined>(undefined);
  /** What the value counts ("Open findings"). */
  readonly label = input.required<string>();
  /** A line under it ("3 new today"). `[slot=sub]` takes richer content. */
  readonly sub = input<string | null | undefined>(undefined);
  /** Written as " / total" after the value. */
  readonly total = input<string | number | null | undefined>(undefined);
  readonly tone = input<OporValueTone>('neutral');
  /** What the tone means, for screen readers ("needs attention"); read after the value. */
  readonly toneLabel = input<string | null | undefined>(undefined);
  readonly variant = input<OporStatVariant>('tile');
  /** A value in words ("Healthy"): the sans face, not the KPI figure. */
  readonly isText = input(false, { transform: booleanAttribute });
  /** Writes a number value (and a number total). Default: the locale's number format. */
  readonly format = input<OporChartFormat | null | undefined>(undefined);

  private readonly formatter = oporValueFormatter(this.format);
  private readonly write = (value: string | number): string => (typeof value === 'string' ? value : this.formatter()(value));
  protected readonly shown = computed(() => {
    const value = this.value();
    return value === null || value === undefined ? '' : this.write(value);
  });
  protected readonly totalText = computed(() => {
    const total = this.total();
    return total === null || total === undefined || total === '' ? null : this.write(total);
  });

  constructor() {
    oporWarnUnknownTone('A Stat', this.tone, OPOR_VALUE_TONES);
    // A value in words (isText: "Healthy") already says what its colour means
    oporWarnToneWithoutLabel('A Stat', () => (this.isText() ? null : this.tone()), this.toneLabel);
  }
}

/**
 * StatGroup: Stats side by side in `cols` columns (4 by default), two columns on a phone (640px or less). Static.
 *
 * ```html
 * <opor-stat-group [cols]="3"><opor-stat … /><opor-stat … /><opor-stat … /></opor-stat-group>
 * ```
 */
@Component({
  selector: 'opor-stat-group',
  exportAs: 'oporStatGroup',
  template: '<ng-content />',
  styleUrl: './stat-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-stat-group',
    '[style.--_cols]': 'columns()',
  },
})
export class OporStatGroup {
  /** Columns per row (4 by default); a phone always shows two. */
  readonly cols = input(4, { transform: (value: unknown) => Math.max(1, Math.round(numberAttribute(value, 4))) });

  // The 640px line is the library's phone width (the same one that turns SidePanel into a sheet)
  private readonly isPhone = oporIsSheet();
  protected readonly columns = computed(() => (this.isPhone() ? Math.min(2, this.cols()) : this.cols()));
}
