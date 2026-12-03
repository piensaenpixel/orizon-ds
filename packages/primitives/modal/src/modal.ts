import { DestroyRef, Directive, computed, forwardRef, inject, input, signal } from '@angular/core';
import { OPOR_SECTION_LEVEL, OporTitledSurface, oporFormat, oporId } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_MODAL_MESSAGES } from './messages';

/**
 * Headless Modal: a dialog that asks for something short (rename, confirm), or, with an `OporModalNavPrimitive`
 * inside, the settings dialog with its sections. See `OporTitledSurface` and `OporDialogSurface` for the open state,
 * the name, the close button and the focus.
 *
 * - The sections inside get heading level 3 (under the `h2` title), or 4 in a settings dialog whose nav shows the
 *   active section as a heading (an `h3`).
 */
@Directive({
  selector: '[oporModalPrimitive]',
  exportAs: 'oporModalPrimitive',
  providers: [{ provide: OPOR_SECTION_LEVEL, useExisting: forwardRef(() => OporModalPrimitive) }],
})
export class OporModalPrimitive extends OporTitledSurface {
  private readonly navs = signal<readonly OporModalNavPrimitive[]>([]);
  /** The settings nav inside, or null. */
  readonly nav = computed(() => this.navs()[0] ?? null);
  override readonly level = computed(() => (this.nav()?.headingText() ? 4 : 3));

  /** Called by the nav inside. Internal. */
  registerNav(nav: OporModalNavPrimitive): () => void {
    this.navs.update((list) => [...list, nav]);
    return () => this.navs.update((list) => list.filter((n) => n !== nav));
  }
}

/**
 * Headless sections of a settings Modal: put it inside the Modal (the UI is `opor-modal-nav`) with the NavItems of
 * each section, and `[slot=footer]` for what goes under them (the person signed in).
 *
 * - `section` is the key of the section shown: when it changes the Modal's body goes back to the top and, if focus
 *   was in content that is gone, it moves to the new content.
 * - `heading` heads the content with the section's name (an `h3`; the sections inside are then `h4`). Leave it empty
 *   for none.
 * - The nav is named "{title} sections" in the language of OporI18n, or by `label`.
 * - Mark the section shown on its NavItem with `isCurrent` (filled, `aria-current="page"`): never a bar on the side.
 */
@Directive({
  selector: '[oporModalNavPrimitive]',
  exportAs: 'oporModalNavPrimitive',
})
export class OporModalNavPrimitive {
  /** The key of the section shown. */
  readonly section = input<string | null | undefined>(undefined);
  /** The section's name, as a heading over its content. */
  readonly heading = input<string | null | undefined>(undefined);
  /** Names the nav. Default: "{title} sections". */
  readonly label = input<string | null | undefined>(undefined);
  private readonly modal = inject(OporModalPrimitive);
  private readonly i18n = inject(OporI18n);
  /** The id of the hidden element that names the nav (it carries `lang`). */
  readonly labelId = oporId('opor-modal-nav-label');
  /** The heading drawn over the content, or null. */
  readonly headingText = computed(() => this.heading()?.trim() || null);
  /** The nav's name. */
  readonly navName = computed(() => {
    const own = this.label()?.trim();
    if (own) return own;
    const m = this.i18n.messages()[OPOR_MODAL_MESSAGES];
    const title = this.modal.title()?.trim();
    return title ? oporFormat(m.navLabel, { title }) : m.navLabelUntitled;
  });
  /** `lang` for the nav's name, only when it is the library's string in another language than the page's. */
  readonly navLang = computed(() => (this.label()?.trim() ? null : this.i18n.langAttribute()));

  constructor() {
    inject(DestroyRef).onDestroy(this.modal.registerNav(this));
  }
}
