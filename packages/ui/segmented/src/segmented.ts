import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { OporSegmentPrimitive, OporSegmentedPrimitive } from '@opor/primitives/segmented';
import { oporHasContent } from '@opor/ui/internal';

/** Option height 20, 24, 28 (default) or 32px, from the --opor-size-segmented-* tokens. */
export type OporSegmentedSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Segment: one option of an `opor-segmented`, on a native `<button>` (a radio with a `value`).
 *
 * - The default slot is its name; `[slot=icon-start]` an icon before it (decoration).
 * - Icon only: leave the default slot empty and name it with `label` (aria-label).
 * - `disabled`: native, out of the tab order and skipped by the arrows.
 *
 * ```html
 * <button opor-segment value="PRO">PRO</button>
 * <button opor-segment value="grid" label="Grid"><svg slot="icon-start" lucideLayoutGrid></svg></button>
 * ```
 */
@Component({
  selector: 'button[opor-segment]',
  exportAs: 'oporSegment',
  hostDirectives: [{ directive: OporSegmentPrimitive, inputs: ['value', 'disabled'] }],
  template: `
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <span #text class="text"><ng-content /></span>
  `,
  styleUrl: './segment.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-segment',
    // An icon-only segment is named by label; one with text keeps its text as its name (WCAG 2.5.3)
    '[attr.aria-label]': 'hasText() ? null : (label() ?? null)',
    '[attr.data-icon-only]': 'hasText() ? null : ""',
  },
})
export class OporSegment {
  /** Names an icon-only segment. Ignored when it has text. */
  readonly label = input<string | undefined>(undefined);

  protected readonly primitive = inject(OporSegmentPrimitive);
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  protected readonly hasText = oporHasContent(() => this.text().nativeElement);
}

/**
 * Segmented: pick one of a few options in place (Oracle version, PRO / PRE / DEV, the variant of a view). A radio group
 * of `button[opor-segment]`: one Tab stop on the selected option, the left and right arrows (and Home and End) move and
 * select, following the reading direction. One pill slides under the selected option.
 *
 * - Named by the label of the Field around it, else `label` (aria-label) or `labelledBy` (ids).
 * - A form control: `[(value)]`, `formControlName` or `ngModel`; `compareWith` for object values. `disabled` turns off
 *   every option.
 * - `size`: `md` by default (28px options); `xs` 20, `sm` 24, `lg` 32px.
 * - Wider than its container, it scrolls sideways inside its track, never the page.
 *
 * ```html
 * <opor-segmented label="Environment" [(value)]="env">
 *   <button opor-segment value="PRO">PRO</button>
 *   <button opor-segment value="PRE">PRE</button>
 *   <button opor-segment value="DEV">DEV</button>
 * </opor-segmented>
 * ```
 */
@Component({
  selector: 'opor-segmented',
  exportAs: 'oporSegmented',
  hostDirectives: [
    {
      directive: OporSegmentedPrimitive,
      inputs: ['value', 'label', 'labelledBy', 'disabled', 'compareWith', 'isRequired', 'isInvalid', 'id', 'describedBy'],
      outputs: ['valueChange'],
    },
  ],
  template: `<span #pill class="pill" data-opor-own aria-hidden="true" [class.is-ready]="isReady()"></span><ng-content />`,
  styleUrl: './segmented.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-segmented',
    '[attr.data-size]': 'size()',
    '[attr.data-has-pill]': 'box() ? "" : null',
    '[style.--_pill-x]': 'box() ? box()!.x + "px" : null',
    '[style.--_pill-w]': 'box() ? box()!.w + "px" : null',
  },
})
export class OporSegmented<T = string> {
  readonly size = input<OporSegmentedSize>('md');

  protected readonly primitive = inject<OporSegmentedPrimitive<T>>(OporSegmentedPrimitive);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly pill = viewChild.required<ElementRef<HTMLElement>>('pill');

  /** Where the pill sits: the selected option's box, measured after each render and on resize. */
  protected readonly box = signal<{ x: number; w: number } | null>(null);
  /** The pill slides only once it has been placed, so it never flies in from the start. */
  protected readonly isReady = signal(false);

  constructor() {
    let frame = 0;
    const measure = () => {
      const on = this.host.querySelector<HTMLElement>(':scope > [data-selected]');
      const next = on ? { x: on.offsetLeft, w: on.offsetWidth } : null;
      const prev = untracked(this.box);
      if (next?.x !== prev?.x || next?.w !== prev?.w) this.box.set(next);
      if (next && !untracked(this.isReady) && !frame && typeof requestAnimationFrame !== 'undefined') {
        frame = requestAnimationFrame(() => this.isReady.set(true));
      }
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    afterRenderEffect(() => {
      this.primitive.chosen();
      this.size();
      this.pill();
      untracked(() => {
        measure();
        // Fonts loading, a container that changes width, options that come and go
        observer?.disconnect();
        observer?.observe(this.host);
        this.host.querySelectorAll(':scope > button').forEach((b) => observer?.observe(b));
      });
    });
    inject(DestroyRef).onDestroy(() => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
    });
  }
}
