import { Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { oporDevWarn } from '@opor/primitives/core';

/**
 * Headless icon-only button: the name of a button that shows only an icon. Use it with `OporButtonPrimitive` on the
 * same `<button>` (or `<a>`), which holds type, disabled and loading; `@opor/ui/icon-button` composes both.
 *
 * - `label` is required: it becomes the `aria-label`, the only name the control has ("Close", "More actions").
 * - A native `title` is a tooltip keyboard and touch users never get: in development it warns and points to a real
 *   tooltip (`description` on OporIconButton).
 *
 * ```html
 * <button oporButtonPrimitive oporIconButtonPrimitive label="Close"><svg aria-hidden="true">…</svg></button>
 * ```
 */
@Directive({
  selector: '[oporIconButtonPrimitive]',
  exportAs: 'oporIconButtonPrimitive',
  host: { '[attr.aria-label]': 'label()' },
})
export class OporIconButtonPrimitive {
  /** The accessible name. */
  readonly label = input.required<string>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('An icon button needs a label: it is its only accessible name.', host);
      if (host.getAttribute('title')) oporDevWarn('A native title is never shown to keyboard or touch users: give the icon button a description instead.', host);
    });
  }
}
