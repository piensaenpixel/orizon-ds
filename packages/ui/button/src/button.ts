import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { oporHasContent } from '@opor/ui/internal';

/** primary (one per surface), secondary (the default), ghost (dense areas), ai and ai-cta (actions of the agent), danger (the one destructive confirmation). */
export type OporButtonVariant = 'primary' | 'secondary' | 'ghost' | 'ai' | 'ai-cta' | 'danger';
/** Height 24, 28, 32 (default) or 36px, from the --opor-size-control-* tokens. */
export type OporButtonSize = 'xs' | 'sm' | 'md' | 'lg';
/**
 * `tint`: the button sits on a tinted or accent surface (a selection bar), not on a card. `inverse`: on a surface that
 * is dark in both themes (a toast, a code block): light text, a light wash on hover and the inverse focus ring.
 */
export type OporButtonSurface = 'default' | 'tint' | 'inverse';

/**
 * Button, on a native `<button>` or `<a>`, so it keeps its role, focus and any directive of the app.
 *
 * - `isDanger` on ghost or secondary writes it in the destructive colour, for an action that deletes or cuts off a
 *   service without a confirmation ("Stop sending"). Never for Cancel or Close. Ignored on other variants.
 * - `loading` while an action runs (prefer it to `disabled`): a spinner instead of the start icon, the button keeps focus,
 *   ignores clicks and announces "Working…" and then "Done" (OporButtonPrimitive, strings from OporI18n).
 * - `disabled` for an action that is not available: native on a `<button>`; on an `<a>`, aria-disabled and out of the
 *   tab order.
 * - `type` is "button" unless you pass "submit". `isStatic` drops the press scale.
 * - Icons are projected: `<svg slot="icon-start">` before the label, `<svg slot="icon-end">` after it. They are
 *   decoration (hidden from screen readers). A button with only an icon is IconButton, not this.
 *
 * ```html
 * <button opor-button variant="primary"><svg slot="icon-start" lucidePlus></svg>New workflow</button>
 * <a opor-button href="/guide">Open the guide</a>
 * ```
 */
@Component({
  selector: 'button[opor-button], a[opor-button]',
  exportAs: 'oporButton',
  hostDirectives: [{ directive: OporButtonPrimitive, inputs: ['disabled', 'loading', 'type', 'isDisabledInteractive'] }],
  template: `
    @if (primitive.loading()) {
      <svg class="spinner" data-opor-own viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
    }
    <span class="slot slot-start" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-start]" /></span>
    <ng-content />
    <span class="slot slot-end" data-opor-own aria-hidden="true"><ng-content select="[slot=icon-end]" /></span>
  `,
  styleUrl: './button.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-surface]': 'surface() === "default" ? null : surface()',
    '[attr.data-danger]': 'hasDangerText() ? "" : null',
    '[attr.data-static]': 'isStatic() ? "" : null',
    '[attr.data-has-text]': 'hasText() ? "" : null',
  },
})
export class OporButton {
  readonly variant = input<OporButtonVariant>('secondary');
  readonly size = input<OporButtonSize>('md');
  readonly surface = input<OporButtonSurface>('default');
  /** Destructive text on ghost or secondary. */
  readonly isDanger = input(false, { transform: booleanAttribute });
  /** No press scale (canvas toolbars, a button that moves with its content). */
  readonly isStatic = input(false, { transform: booleanAttribute });

  protected readonly primitive = inject(OporButtonPrimitive);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Text beside the icons: the icon side then takes a little less padding. */
  protected readonly hasText = oporHasContent(() => this.host);

  protected readonly hasDangerText = computed(() => this.isDanger() && (this.variant() === 'ghost' || this.variant() === 'secondary'));
}
