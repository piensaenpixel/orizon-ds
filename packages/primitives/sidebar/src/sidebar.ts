import { Directive, booleanAttribute, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { oporLandmark } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_NAV_GROUP } from '@opor/primitives/nav-item';
import { OPOR_SIDEBAR_MESSAGES } from './messages';

/**
 * Headless side menu: the app's main navigation landmark, which can collapse to icons. `@opor/ui/sidebar` draws it
 * (logo, workspace selector, groups, items).
 *
 * - A navigation landmark named "Main" (from OporI18n, or `label`): on a `<nav>` it keeps the native role, on any
 *   other element it gets role="navigation".
 * - `isCollapsed` (two-way: `[(isCollapsed)]`) collapses every NavGroup and NavItem inside: it provides
 *   `OPOR_NAV_GROUP`. `toggle()` flips it; bind `collapsed()` as aria-pressed on the button that does it.
 * - `messages()`: the landmark's name, the collapse button and the workspace label, in the language of OporI18n.
 */
@Directive({
  selector: '[oporSidebarPrimitive]',
  exportAs: 'oporSidebarPrimitive',
  providers: [{ provide: OPOR_NAV_GROUP, useFactory: () => ({ isCollapsed: inject(OporSidebarPrimitive).collapsed }) }],
  host: {
    '[attr.role]': 'landmark.role',
    '[attr.aria-label]': 'labelledBy() ? null : landmark.label()',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[attr.data-collapsed]': 'collapsed() ? "" : null',
  },
})
export class OporSidebarPrimitive {
  /** The name of the landmark. Default: "Main", in the language of OporI18n. */
  readonly label = input<string | null | undefined>(undefined);
  /** Only icons. Two-way: `[(isCollapsed)]`. */
  readonly isCollapsed = input(false, { transform: booleanAttribute });
  readonly isCollapsedChange = output<boolean>();

  private readonly i18n = inject(OporI18n);
  readonly messages = computed(() => this.i18n.messages()[OPOR_SIDEBAR_MESSAGES]);
  /** `lang` for those strings, only when it differs from the page's. */
  readonly langAttribute = this.i18n.langAttribute;
  protected readonly landmark = oporLandmark(this.label, () => this.messages().label);
  /** The landmark's name: `label`, else "Main". */
  readonly name = this.landmark.label;
  /**
   * `lang` for the name, only when it is the library's string in another language than the page's. An aria-label
   * cannot carry it: a UI that draws text names the landmark with a hidden element in that language instead
   * (`aria-labelledby`).
   */
  readonly nameLang = computed(() => (this.label()?.trim() ? null : this.langAttribute()));
  private readonly nameElement = signal<string | null>(null);
  protected readonly labelledBy = computed(() => (this.nameLang() ? this.nameElement() : null));

  /** The UI draws the name in a hidden element with this id (in `nameLang`): while `nameLang()` is set, it names the landmark. */
  nameWith(id: string): void {
    this.nameElement.set(id);
  }
  /** Collapsed now (follows `isCollapsed`, and `toggle()`). */
  readonly collapsed = linkedSignal(() => this.isCollapsed());

  /** Collapses or expands the menu. */
  toggle(): void {
    this.collapsed.set(!this.collapsed());
    this.isCollapsedChange.emit(this.collapsed());
  }
}
