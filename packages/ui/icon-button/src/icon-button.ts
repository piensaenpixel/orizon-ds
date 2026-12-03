import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, inject, input } from '@angular/core';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { oporDevWarn, type OporSide } from '@opor/primitives/core';
import { OporIconButtonPrimitive } from '@opor/primitives/icon-button';
import { OPOR_TOOLTIP_DELAY_MS, oporTooltip } from '@opor/ui/tooltip';

/** Square 18, 24, 28 (default) or 32px, from the --opor-size-icon-button-* tokens; icons 12, 14, 16, 18px. */
export type OporIconButtonSize = 'xs' | 'sm' | 'md' | 'lg';
/**
 * `tint`: the button sits on a tinted or accent surface (a selection bar), not on a card. `inverse`: on a surface that
 * is dark in both themes (a toast, a code block): light text, a light wash on hover and the inverse focus ring.
 */
export type OporIconButtonSurface = 'default' | 'tint' | 'inverse';
/** `default`: quiet, no fill until hover. `boxed`: on the surface colour with a hairline edge (beside a field). */
export type OporIconButtonVariant = 'default' | 'boxed';

/**
 * IconButton: a square button with only an icon, on a native `<button>` (or `<a>`).
 *
 * - `label` is required: it is the accessible name, and it shows in a Tooltip on hover and keyboard focus (not a native
 *   title, which keyboard users never see). `description`, a longer text that says more than the label ("Copy link to
 *   this page"), shows instead and is read as a description. `hasTooltip="false"` drops the tooltip; `tooltipSide`
 *   moves it (bottom in a top bar).
 * - The icon goes in `[slot=icon]`; it is decoration (hidden from screen readers) and takes the size of the button.
 * - Sizes: xs 18, sm 24, md 28 (default), lg 32px. xs and sm reach a 24px+ hit area with an invisible margin; on touch
 *   screens every size gets 44 x 44.
 * - `variant="boxed"` gives it the surface colour and a hairline edge, to sit beside a field or on a busy background.
 * - `isDanger` for a destructive action (delete, remove, disconnect); never for Close or Cancel. `surface="tint"` on a
 *   tinted surface; `isStatic` drops the press scale.
 * - `loading` shows a spinner instead of the icon and keeps focus; `disabled` when the action is not available. For a
 *   "Coming soon" one add `isDisabledInteractive` (it stays focusable and ignores activation) and say why in
 *   `description`: `<button opor-icon-button label="Rename" disabled isDisabledInteractive description="Coming soon">`.
 *
 * ```html
 * <button opor-icon-button label="Close"><svg slot="icon" lucideX></svg></button>
 * ```
 */
@Component({
  selector: 'button[opor-icon-button], a[opor-icon-button]',
  exportAs: 'oporIconButton',
  hostDirectives: [
    { directive: OporButtonPrimitive, inputs: ['disabled', 'loading', 'type', 'isDisabledInteractive'] },
    { directive: OporIconButtonPrimitive, inputs: ['label'] },
  ],
  template: `
    @if (button.loading()) {
      <svg class="spinner" data-opor-own viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
    }
    <span class="slot" data-opor-own aria-hidden="true"><ng-content select="[slot=icon]" /></span>
  `,
  styleUrl: './icon-button.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-icon-button',
    '[attr.data-size]': 'size()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-surface]': 'surface() === "default" ? null : surface()',
    '[attr.data-danger]': 'isDanger() ? "" : null',
    '[attr.data-static]': 'isStatic() ? "" : null',
  },
})
export class OporIconButton {
  /** A longer text for the tooltip ("Copy link to this page"), read as a description. Ignored when the label already says it. */
  readonly description = input<string | null | undefined>(undefined);
  /** Show the tooltip (default). `false` drops it. */
  readonly hasTooltip = input(true, { transform: booleanAttribute });
  readonly tooltipSide = input<OporSide>('top');
  readonly size = input<OporIconButtonSize>('md');
  readonly variant = input<OporIconButtonVariant>('default');
  readonly surface = input<OporIconButtonSurface>('default');
  /** Destructive: the icon in the destructive colour, a red wash on hover and keyboard focus. */
  readonly isDanger = input(false, { transform: booleanAttribute });
  /** No press scale (canvas toolbars, a button that moves with its content). */
  readonly isStatic = input(false, { transform: booleanAttribute });

  protected readonly button = inject(OporButtonPrimitive);
  private readonly name = inject(OporIconButtonPrimitive);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** A description the label already contains ("More actions" in "More actions for Nightly batch") adds nothing. */
  private readonly saysMore = computed(() => {
    const text = this.description()?.trim();
    return !!text && !this.name.label().toLowerCase().includes(text.toLowerCase());
  });

  constructor() {
    oporTooltip(this.host, {
      content: () => (!this.hasTooltip() ? null : this.saysMore() ? this.description() : this.name.label()),
      variant: () => (this.saysMore() ? 'description' : 'label'),
      side: this.tooltipSide,
      delay: () => OPOR_TOOLTIP_DELAY_MS,
    });
    afterNextRender(() => {
      if (!this.host.querySelector('[slot="icon"]')) oporDevWarn('opor-icon-button has no icon: put it in [slot=icon].', this.host);
    });
  }
}
